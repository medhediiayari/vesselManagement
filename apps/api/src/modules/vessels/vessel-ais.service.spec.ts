import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { getNextMillis, JobsOptions } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { QUEUES, SCHEDULED_JOBS } from '../jobs/queues';
import { SchedulerBootstrap, SchedulerRegistry } from '../jobs/scheduler.service';
import { VesselAisService } from './vessel-ais.service';

jest.mock('../../config/env', () => ({ env: () => ({ WORKERS_ENABLED: true, VESSELAPI_KEY: 'test' }) }));

async function setup() {
  const cache = new Map<string, string>();
  const queue = {
    add: jest.fn(),
    client: {
      get: async (key: string) => cache.get(key),
      set: async (key: string, value: string) => cache.set(key, value),
    },
  };
  const module = await Test.createTestingModule({
    providers: [
      VesselAisService, SchedulerRegistry, SchedulerBootstrap,
      { provide: getQueueToken(QUEUES.SCHEDULER), useValue: queue },
      { provide: getQueueToken(QUEUES.FILES), useValue: { add: jest.fn() } },
      { provide: PrismaService, useValue: { vessel: { findFirst: async () => ({ id: 'isk', mmsi: '672296000' }) } } },
    ],
  }).compile();
  await module.init();
  const run = module.get(SchedulerRegistry).get(SCHEDULED_JOBS.ISKANDER_AIS)!;
  const read = () => module.get(VesselAisService).read('isk', '672296000');
  return { queue, run, read };
}

describe('Suivi AIS d’ISKANDER', () => {
  afterEach(() => jest.restoreAllMocks());

  it('planifie exactement les quatre créneaux de Tunis sur 31 jours, sans relance', async () => {
    const { queue } = await setup();
    const times: string[] = [];
    for (const [name, , options] of queue.add.mock.calls) {
      if (name !== SCHEDULED_JOBS.ISKANDER_AIS) continue;
      const { repeat, attempts }: JobsOptions = options;
      expect(attempts).toBe(1);
      let date = Date.parse('2026-12-31T22:59:59Z');
      const end = Date.parse('2027-01-31T23:00:00Z');
      while ((date = getNextMillis(date, repeat!) ?? end) < end) {
        times.push(new Date(date).toLocaleTimeString('fr-FR', { timeZone: 'Africa/Tunis' }));
      }
    }
    expect(times).toHaveLength(124);
    for (const time of ['00:00:00', '09:00:00', '11:30:00', '15:00:00']) {
      expect(times.filter((t) => t === time)).toHaveLength(31);
    }
  });

  it('ne dépense rien à la lecture, pour un doublon ou pour un créneau manqué', async () => {
    const { run, read } = await setup();
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValueOnce(Response.json({
      vesselPosition: { imo: 9375587, mmsi: 672296000, latitude: 0, longitude: -1, sog: 0, timestamp: '2026-01-01T00:00:00Z' },
    })).mockResolvedValueOnce(new Response(null, { status: 404 }));
    const now = Date.now();
    await run(now - 3600000);
    await read();
    expect(fetchMock).not.toHaveBeenCalled();
    await run(now - 1000);
    await run(now - 1000);
    expect(await read()).toMatchObject({ state: 'OK', position: { latitude: '0', speedKnots: '0' } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await run(now);
    expect(await read()).toMatchObject({ state: 'NO_DATA', position: { longitude: '-1' } });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('écarte un MMSI incohérent et signale l’échec sans afficher de fausse position', async () => {
    const { run, read } = await setup();
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(Response.json({
      vesselPosition: { imo: 9375587, mmsi: 111111111, latitude: 36, longitude: 10, timestamp: '2026-01-01T00:00:00Z' },
    }));
    await expect(run(Date.now())).rejects.toThrow('identité');
    expect(await read()).toMatchObject({ state: 'ERROR', position: null });
  });
});
