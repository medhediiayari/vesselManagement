import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import { z } from 'zod';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { QUEUES, SCHEDULED_JOBS } from '../jobs/queues';
import { SchedulerRegistry } from '../jobs/scheduler.service';

export const ISKANDER_IMO = '9375587';
const TTL_SECONDS = 7 * 86400;
const positionSchema = z.object({
  mmsi: z.number().int().min(100000000).max(999999999),
  imo: z.literal(Number(ISKANDER_IMO)).nullish(),
  timestamp: z.string().datetime({ offset: true }),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  cog: z.number().min(0).lt(360).nullish(),
  sog: z.number().min(0).max(102.2).nullish(),
  suspected_glitch: z.literal(false).optional(),
});
const responseSchema = z.object({
  vesselPosition: positionSchema,
  positionCheck: z.object({ identity_match: z.literal(true).nullish() }).nullish(),
  vesselEta: z.object({
    destination: z.string().nullish(),
    eta: z.string().datetime({ offset: true }).nullish(),
  }).nullish(),
});
const checkSchema = z.object({
  state: z.enum(['OK', 'NO_DATA', 'ERROR', 'CHECKING']),
  checkedAt: z.string().datetime(),
  scheduledAt: z.number(),
});

function cacheKey(id: string, mmsi: string | null) {
  return `amc:ais:${ISKANDER_IMO}:${id}:${mmsi ?? ''}`;
}

@Injectable()
export class VesselAisService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scheduler: SchedulerRegistry,
    @InjectQueue(QUEUES.SCHEDULER) private readonly queue: Queue,
  ) {}

  onModuleInit() {
    this.scheduler.register(SCHEDULED_JOBS.ISKANDER_AIS, (scheduledAt) => this.refresh(scheduledAt));
  }

  async read(id: string, mmsi: string | null) {
    if (!env().VESSELAPI_KEY) return { state: 'DISABLED' };
    const key = cacheKey(id, mmsi);
    const redis = await this.queue.client;
    const [last, data] = await Promise.all([redis.get(`${key}:check`), redis.get(key)]);
    const check = last ? checkSchema.parse(JSON.parse(last)) : null;
    const cached = data ? responseSchema.parse(JSON.parse(data)) : null;
    const p = cached?.vesselPosition;
    return {
      state: check?.state ?? 'WAITING',
      checkedAt: check?.checkedAt,
      position: p ? {
        reportDateUtc: new Date(p.timestamp).toISOString(),
        latitude: String(p.latitude),
        longitude: String(p.longitude),
        speedKnots: p.sog?.toString() ?? null,
        courseDeg: p.cog?.toString() ?? null,
        nextPort: cached?.vesselEta?.destination ?? null,
        etaNextPort: cached?.vesselEta?.eta ? new Date(cached.vesselEta.eta).toISOString() : null,
      } : null,
    };
  }

  private async refresh(scheduledAt: number | undefined) {
    const apiKey = env().VESSELAPI_KEY;
    if (!apiKey) return { skipped: 'VESSELAPI_KEY absente' };
    // Ne pas consommer de quota pour un créneau manqué pendant un arrêt du serveur.
    if (!scheduledAt || Date.now() - scheduledAt > 5 * 60_000) return { skipped: 'Créneau dépassé' };
    const ship = await this.prisma.vessel.findFirst({
      where: { imoNumber: ISKANDER_IMO, status: { in: ['ACTIVE', 'LAID_UP'] } },
      select: { id: true, mmsi: true },
    });
    if (!ship) return { skipped: 'Navire hors flotte' };

    const redis = await this.queue.client;
    const key = cacheKey(ship.id, ship.mmsi);
    const last = await redis.get(`${key}:check`);
    if (last && checkSchema.parse(JSON.parse(last)).scheduledAt >= scheduledAt) return { skipped: 'Créneau déjà traité' };
    const checkedAt = new Date().toISOString();
    const record = (state: z.infer<typeof checkSchema>['state']) =>
      redis.set(`${key}:check`, JSON.stringify({ state, scheduledAt, checkedAt }), { EX: TTL_SECONDS });
    await record('CHECKING');
    try {
      const res = await fetch(`https://api.vesselapi.com/v1/vessel/${ISKANDER_IMO}/position?filter.idType=imo`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(15_000),
        redirect: 'error',
      });
      if (res.status === 404) {
        await record('NO_DATA');
        return { state: 'NO_DATA' };
      }
      if (!res.ok) throw new Error(`VesselAPI : HTTP ${res.status}`);
      const result = responseSchema.safeParse(await res.json());
      if (!result.success) throw new Error('VesselAPI : réponse invalide ou position suspecte');
      const p = result.data.vesselPosition;
      if ((!p.imo && !ship.mmsi) || (ship.mmsi && String(p.mmsi) !== ship.mmsi) || Date.parse(p.timestamp) > Date.now()) {
        throw new Error('VesselAPI : identité ou date incohérente');
      }
      const previous = await redis.get(key);
      if (!previous || Date.parse(p.timestamp) >= Date.parse(responseSchema.parse(JSON.parse(previous)).vesselPosition.timestamp)) {
        await redis.set(key, JSON.stringify(result.data), { EX: TTL_SECONDS });
      }
      await record('OK');
      return { state: 'OK' };
    } catch (error) {
      await record('ERROR');
      throw error;
    }
  }
}
