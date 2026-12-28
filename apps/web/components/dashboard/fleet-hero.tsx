import { ArrowUpRight, CalendarDays, ChevronRight, ScanLine, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/format';
import { Skeleton } from '@/components/ui/states';
import { CargoScene } from './cargo-scene';

export interface HeroKpi {
  key: string;
  icon: LucideIcon;
  value: ReactNode;
  label: string;
  sub?: ReactNode;
  /** Renfort visuel du sous-libellé ; le texte porte toujours le sens */
  tone?: 'warn' | 'danger' | 'ok';
  href?: string;
}

/** Mêmes dégradés que la scène (horizon à 214/320 = 66,9 %) pour un raccord invisible à gauche du SVG. */
export const SKY_SEA = 'linear-gradient(180deg,#0B1F33 0%,#1C3A56 36.8%,#5E5363 66.9%,#1A3B57 66.9%,#081828 100%)';

const TONE: Record<NonNullable<HeroKpi['tone']>, string> = {
  warn: 'text-warn',
  danger: 'text-danger',
  ok: 'text-ok',
};

/**
 * Scène de passerelle au crépuscule : vraquier AMC sur l'horizon, en SVG léger (aucune image distante).
 * Purement décorative (aria-hidden). Hauteur = hauteur du bandeau, ancrée à droite : le navire garde la même
 * échelle quelle que soit la largeur ; le fond CSS du bandeau prolonge le ciel et la mer à gauche (SKY_SEA).
 */
export function SeaScene({ className }: { className?: string }) {
  const hatches = Array.from({ length: 7 }, (_, i) => 785 + i * 32);
  const cranes = [813, 877, 941, 1005];
  const windowsX = Array.from({ length: 7 }, (_, i) => 1046 + i * 8.5);
  return (
    <svg className={className} viewBox="0 0 1440 320" preserveAspectRatio="xMaxYMid meet" aria-hidden focusable="false">
      <defs>
        <linearGradient id="amc-hero-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0B1F33" />
          <stop offset="0.55" stopColor="#1C3A56" />
          <stop offset="1" stopColor="#5E5363" />
        </linearGradient>
        <radialGradient id="amc-hero-glow" cx="1235" cy="214" r="460" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F9C37F" stopOpacity="0.95" />
          <stop offset="0.25" stopColor="#E48A55" stopOpacity="0.6" />
          <stop offset="0.6" stopColor="#8A5A62" stopOpacity="0.25" />
          <stop offset="1" stopColor="#1C3A56" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="amc-hero-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A3B57" />
          <stop offset="1" stopColor="#081828" />
        </linearGradient>
      </defs>

      <rect width="1440" height="214" fill="url(#amc-hero-sky)" />
      <rect width="1440" height="214" fill="url(#amc-hero-glow)" />
      <circle cx="1235" cy="208" r="20" fill="#FCDDA6" />

      <rect y="214" width="1440" height="106" fill="url(#amc-hero-sea)" />
      {/* Reflet du soleil : traits horizontaux qui s'élargissent vers l'avant-plan */}
      {[
        [218, 26, 0.75],
        [224, 40, 0.55],
        [232, 58, 0.42],
        [242, 80, 0.3],
        [254, 104, 0.22],
        [268, 130, 0.14],
        [284, 160, 0.09],
      ].map(([y, w, o]) => (
        <rect key={y} x={1235 - w / 2} y={y} width={w} height={2} rx={1} fill="#F9C37F" opacity={o} />
      ))}
      {[236, 252, 272, 296].map((y, i) => (
        <rect key={y} x={i % 2 ? 120 : 40} y={y} width={i % 2 ? 520 : 760} height={1} fill="#FFFFFF" opacity={0.05} />
      ))}

      {/* Vraquier, cap à gauche : coque, panneaux de cale, grues, château arrière */}
      <ellipse cx="925" cy="229" rx="236" ry="5" fill="#04101C" opacity="0.55" />
      <g fill="#071523">
        <path d="M700 198 L762 198 L766 206 L1128 206 L1132 200 L1152 200 L1146 226 L722 226 Z" />
        {hatches.map((x) => (
          <rect key={x} x={x} y={200} width={26} height={6} rx={1} />
        ))}
        {cranes.map((x) => (
          <g key={x}>
            <rect x={x - 2} y={184} width={4} height={22} />
            <rect x={x - 4.5} y={182} width={9} height={6} rx={1} />
          </g>
        ))}
        <rect x="1040" y="168" width="72" height="38" />
        <rect x="1048" y="157" width="56" height="12" />
        <rect x="1034" y="151" width="84" height="7" rx="1" />
        <path d="M1093 151 L1112 151 L1110 129 L1096 127 Z" />
        <rect x="1061" y="118" width="2" height="34" />
        <rect x="1055" y="126" width="14" height="1.6" />
      </g>
      <g stroke="#071523" strokeWidth="2.4" strokeLinecap="round">
        {cranes.map((x) => (
          <line key={x} x1={x} y1={185} x2={x - 24} y2={164} />
        ))}
      </g>
      <g fill="#FCD9A0">
        {windowsX.map((x) => (
          <rect key={`a${x}`} x={x} y={175} width={4.5} height={3} opacity={0.6} />
        ))}
        {windowsX.slice(1, 6).map((x) => (
          <rect key={`b${x}`} x={x} y={186} width={4.5} height={3} opacity={0.4} />
        ))}
        {Array.from({ length: 9 }, (_, i) => 1039 + i * 8.6).map((x) => (
          <rect key={`c${x}`} x={x} y={153} width={5} height={2.4} opacity={0.75} />
        ))}
        <circle cx="1062" cy="118" r="1.8" fill="#FFE7B8" />
      </g>
    </svg>
  );
}

export function AdminFleet({ scope, context, kpis, loading }: {
  scope: string;
  context: ReactNode;
  kpis: HeroKpi[];
  loading: boolean;
}) {
  const fleet = kpis.filter((k) => ['vessels', 'crew', 'voyages'].includes(k.key));
  const monitoring = kpis.filter((k) => !fleet.includes(k));
  if (loading) {
    return (
      <div role="status" className="grid gap-5 xl:grid-cols-[3fr_2fr]">
        <span className="sr-only">Chargement des indicateurs…</span>
        <Skeleton className="h-72 rounded-xl bg-navy-100" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }
  return (
    <div className={cn('grid gap-5', monitoring.length > 0 && 'xl:grid-cols-[minmax(0,3fr)_minmax(380px,2fr)]')}>
      <section aria-label="Vue de la flotte" className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-xl bg-[#092f49] text-white">
        <div className="relative flex min-h-[182px] flex-1 flex-col justify-center px-5 py-6 sm:px-7">
          <div className="absolute inset-y-0 right-0 -z-10 w-full overflow-hidden">
            <CargoScene className="pointer-events-none absolute right-0 top-0 h-full w-auto max-w-none max-[480px]:h-[75%]" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#092f49] via-[#092f49]/80 to-transparent sm:via-[#092f49]/25" />
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#092f49] from-50% min-[481px]:hidden" />
          </div>
          <p className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.14em] text-teal-100">
            <ScanLine className="h-4 w-4" aria-hidden /> Périmètre
          </p>
          <h2 className="mt-2 max-w-[72%] break-words text-xl font-semibold leading-tight text-white sm:max-w-[58%] sm:text-[34px]">{scope}</h2>
          <div className="mt-3 max-w-[70%] text-sm text-white/90">{context}</div>
        </div>
        <ul className="flex divide-x divide-white/15 border-t border-white/15 bg-navy-950/60 py-4" aria-label="Indicateurs de la flotte">
          {fleet.map(({ key, label, value, icon: Icon, href, sub, tone }) => {
            const body = (
              <span className="block px-2 [overflow-wrap:anywhere] sm:px-5">
                <span className="flex items-center gap-2">
                  <Icon className="h-5 w-5 shrink-0 text-teal-100" aria-hidden />
                  <span className="tabular text-xl font-semibold">{value}</span>
                  {href && <ArrowUpRight className="ml-auto hidden h-4 w-4 text-white/60 group-hover:text-white sm:block" aria-hidden />}
                </span>
                <span className="mt-1 block text-sm font-medium">{label}</span>
                <span className={cn('mt-0.5 block text-xs', tone === 'warn' ? 'text-[#F8C77E]' : 'text-white/70')}>{sub}</span>
              </span>
            );
            return (
              <li key={key} className="min-w-0 flex-1">
                {href ? <Link href={href} className="group block h-full hover:underline focus-visible:-outline-offset-2 focus-visible:outline-white">{body}</Link> : body}
              </li>
            );
          })}
        </ul>
      </section>
      {monitoring.length > 0 && (
        <section className="panel flex flex-col rounded-xl px-5 pb-1 pt-5">
          <h2 className="text-[18px] font-semibold">Suivi opérationnel</h2>
          <ul className="flex flex-1 flex-col divide-y divide-line">
            {monitoring.map(({ key, label, value, icon: Icon, href, sub, tone }) => {
              const body = (
                <>
                  <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-lg', tone === 'danger' ? 'bg-danger-bg text-danger' : tone === 'warn' ? 'bg-warn-bg text-warn' : 'bg-action-50 text-action')}>
                    <Icon className="h-[22px] w-[22px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-navy group-hover:text-action">{label}</span>
                    <span className={cn('mt-0.5 block text-sm', tone ? TONE[tone] : 'text-ink-muted')}>{sub}</span>
                  </span>
                  <span className="tabular text-[26px] font-semibold text-navy">{value}</span>
                  {href && <ChevronRight className="h-4 w-4 text-ink-soft group-hover:text-action" aria-hidden />}
                </>
              );
              return (
                <li key={key} className="flex flex-1">
                  {href ? (
                    <Link href={href} className="group -mx-2 flex flex-1 items-center gap-3 rounded-lg px-2 py-3 hover:bg-surface-sunken">{body}</Link>
                  ) : <div className="flex flex-1 items-center gap-3 py-3">{body}</div>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

export function FleetHero({
  greeting,
  context,
  meta,
  kpis,
  loading,
}: {
  greeting: string;
  context: ReactNode;
  /** Date, fraîcheur des données, vue (rôles) */
  meta?: ReactNode;
  kpis: HeroKpi[];
  loading?: boolean;
}) {
  return (
    <section aria-labelledby="dashboard-title" className="panel overflow-hidden rounded-xl">
      <div className="relative isolate bg-navy-950 px-4 pb-20 pt-5 text-white sm:px-7 md:py-6">
        <div className="absolute inset-x-0 bottom-0 -z-10 h-24 overflow-hidden min-[380px]:h-28 md:h-full" style={{ background: SKY_SEA }} aria-hidden>
          <SeaScene className="absolute bottom-0 right-0 aspect-[9/2] h-full w-auto max-w-none" />
        </div>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,transparent_42px,#0B1F33_96px)] md:bg-[linear-gradient(90deg,#0B1F33_0%,rgba(11,31,51,0.85)_38%,transparent_75%)]" aria-hidden />
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs font-semibold uppercase tracking-[0.08em] text-teal-100 sm:gap-x-4">
            <span className="inline-flex items-center gap-2"><span className="hidden h-0.5 w-6 bg-teal sm:block" />Tableau de bord</span>
          </div>
          <h1 id="dashboard-title" className="mt-1.5 text-xl font-semibold text-white sm:text-2xl">
            {greeting}
          </h1>
          <div className="mt-1 text-white/90">{context}</div>
          {meta && (
            <div className="mt-3 flex items-start gap-1.5 text-xs text-white/80">
              <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
              <span>{meta}</span>
            </div>
          )}
        </div>
      </div>

      <ul className="flex flex-wrap [&>li]:min-w-0 [&>li]:flex-[1_0_50%] [&>li]:shadow-panel sm:[&>li]:basis-1/3 xl:[&>li]:basis-0" aria-label="Indicateurs clés">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="p-4">
                <Skeleton className="h-[76px] w-full" />
              </li>
            ))
          : kpis.map(({ key, icon: Icon, label, value, sub, tone, href }) => {
              const body = (
                <span className="block px-3 py-3.5 min-[1400px]:px-4">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-ink-muted">
                    <Icon className="h-[18px] w-[18px] shrink-0 text-action" strokeWidth={1.8} aria-hidden />
                    {label}
                  </span>
                  <span className="tabular mt-1 block text-[26px] font-semibold leading-8 text-navy">{value}</span>
                  {sub && <span className={cn('mt-0.5 block text-xs', tone ? ['font-medium', TONE[tone]] : 'text-ink-muted')}>{sub}</span>}
                </span>
              );
              return (
                <li key={key}>
                  {href ? (
                    <Link href={href} className="block h-full transition-colors hover:bg-action-50 focus-visible:-outline-offset-2">
                      {body}
                    </Link>
                  ) : body}
                </li>
              );
            })}
      </ul>
    </section>
  );
}
