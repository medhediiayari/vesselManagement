'use client';

import { useQuery } from '@tanstack/react-query';
import { ExternalLink, MapPinOff, RefreshCw, Ship } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { formatPosition } from '@/components/noon/lib';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/field';
import { DefinitionGrid, PageHeader, Panel } from '@/components/ui/page';
import { EmptyState, ErrorState, Forbidden, LoadingBlock } from '@/components/ui/states';
import { api } from '@/lib/api';
import { cn, fmtDecimal, fmtRelative } from '@/lib/format';
import { useSession } from '@/lib/session';
import { isAis, utc, withPositions, type TrackingDto } from './tracking';

const FleetMap = dynamic(() => import('./fleet-map'), { ssr: false, loading: () => <LoadingBlock rows={8} /> });

const AIS_LABELS = {
  DISABLED: 'Clé API non configurée',
  WAITING: 'En attente du premier relevé',
  CHECKING: 'Consultation en cours',
  NO_DATA: 'Aucun signal disponible sur les 80 dernières heures',
  OK: 'Dernière consultation réussie',
  ERROR: 'Échec de la dernière consultation',
};

export default function TrackingPage() {
  const { can, me, selectedVesselIds } = useSession();
  const [vesselId, setVesselId] = useState('');
  const [reportId, setReportId] = useState('');
  const allowed = can('vessels.track');
  const query = useQuery({
    queryKey: ['vessel-tracking', me.sessionId],
    queryFn: () => api.get<TrackingDto[]>('/vessels/tracking'),
    enabled: allowed,
    refetchInterval: 60_000,
    retry: false,
  });

  const fleet = useMemo(() => (query.data ?? [])
    .filter((v) => !selectedVesselIds.length || selectedVesselIds.includes(v.id))
    .map(withPositions), [query.data, selectedVesselIds]);
  const selectVessel = useCallback((id: string) => {
    setVesselId(id);
    setReportId('');
  }, []);

  if (!allowed) return <Forbidden />;
  if (query.error) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  if (!query.data) return <LoadingBlock />;

  const vessel = fleet.find((v) => v.id === vesselId) ?? fleet[0];
  const latest = vessel?.positions[0];
  const report = vessel?.positions.find((r) => r.id === reportId) ?? latest;
  const positioned = fleet.filter((v) => v.positions.length).length;
  const ais = vessel?.imoNumber ? `imo=${vessel.imoNumber}` : vessel?.mmsi ? `mmsi=${vessel.mmsi}` : null;

  return (
    <>
      <PageHeader
        title="Suivi de flotte"
        description="Dernières positions connues · Noon Reports et relevés AIS programmés, hors temps réel."
        actions={
          <Button variant="secondary" loading={query.isFetching} onClick={() => query.refetch()}>
            {!query.isFetching && <RefreshCw className="h-4 w-4" aria-hidden />} Actualiser
          </Button>
        }
      />
      {!vessel ? (
        <EmptyState title="Aucun navire à suivre" description="Aucun navire actif ou désarmé dans la sélection." />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section className="panel min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <Ship className="h-5 w-5 shrink-0 text-action" aria-hidden />
                <Select aria-label="Navire à suivre" className="min-w-0 max-w-xs" value={vessel.id} onChange={(e) => selectVessel(e.target.value)}>
                  {fleet.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </Select>
              </div>
              <span className="text-sm text-ink-muted">Sur la carte : {positioned} / {fleet.length}</span>
            </div>
            <FleetMap fleet={fleet} vessel={vessel} report={report} onVessel={selectVessel} onReport={setReportId} />
            <div className="flex flex-wrap gap-x-5 gap-y-2 p-4 text-xs text-ink-muted">
              <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-action" />Dernière position</span>
              <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-navy-600" />Historique du navire</span>
              <span className="ml-auto">Carte indicative · Ne pas utiliser pour la navigation</span>
            </div>
          </section>

          <div className="min-w-0 space-y-5">
            <Panel title={vessel.name}>
              <DefinitionGrid items={[['IMO', vessel.imoNumber], ['MMSI', vessel.mmsi]]} />
              {vessel.ais && (
                <div className="mt-4 rounded-lg bg-action-50 p-3 text-sm">
                  <p className="font-semibold text-action-700">AIS · VesselAPI</p>
                  <p className={cn(['DISABLED', 'ERROR'].includes(vessel.ais.state) && 'text-warn')}>{AIS_LABELS[vessel.ais.state]}</p>
                  {vessel.ais.checkedAt && <p className="text-xs text-ink-muted">{utc(vessel.ais.checkedAt)}</p>}
                  <p className="mt-1 text-xs text-ink-muted">Tunis · 00:00 · 09:00 · 11:30 · 15:00</p>
                </div>
              )}
              <div className="my-4 border-t border-line pt-4" aria-live="polite">
                {report ? (
                  <>
                    <p className="font-semibold text-navy">
                      {report === latest ? 'Dernière position' : 'Position historique'} · {isAis(report) ? 'AIS' : 'Noon Report'}
                    </p>
                    <p className="mt-1 font-mono text-sm">{formatPosition(report.latitude, report.longitude)}</p>
                    <p className="mb-4 text-sm text-ink-muted">{utc(report.reportDateUtc)} · {fmtRelative(report.reportDateUtc)}</p>
                    {latest && Date.now() - Date.parse(latest.reportDateUtc) > 86_400_000 && (
                      <p className="mb-4 rounded-lg bg-warn-bg p-2 text-sm text-warn">Dernier relevé il y a plus de 24 h.</p>
                    )}
                    <DefinitionGrid items={[
                      ['Vitesse', report.speedKnots !== null ? `${fmtDecimal(report.speedKnots, 2)} kn` : null],
                      [isAis(report) ? 'Route fond' : 'Cap', report.courseDeg !== null ? `${fmtDecimal(report.courseDeg, 1)}°` : null],
                      ['Prochain port', report.nextPort],
                      ['Arrivée prévue', report.etaNextPort && utc(report.etaNextPort)],
                    ]} />
                    {!isAis(report) && can('noon.view') && (
                      <Link href={`/noon-reports/${report.id}`} className="mt-3 inline-block font-medium text-action hover:underline">
                        Ouvrir le rapport
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <p className="flex items-center gap-2 font-semibold text-navy"><MapPinOff className="h-4 w-4" aria-hidden />Aucune position déclarée</p>
                    <p className="mt-1 text-sm text-ink-muted">Le navire apparaîtra dès réception d’un Noon Report avec coordonnées{vessel.ais ? ' ou d’une position AIS' : ''}.</p>
                    {can('noon.create') && (
                      <Link href={`/noon-reports/new?vesselId=${vessel.id}`} className="mt-3 inline-block font-medium text-action hover:underline">
                        Créer un Noon Report
                      </Link>
                    )}
                  </>
                )}
              </div>
              {ais ? (
                <>
                  <a className="flex min-h-10 items-center justify-center gap-2 rounded-lg bg-action px-3 py-2 text-center font-medium text-white hover:bg-action-700"
                    href={`https://www.vesselfinder.com/?${ais}`} target="_blank" rel="noopener noreferrer">
                    Voir l’AIS sur VesselFinder <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
                  </a>
                  <p className="mt-2 text-xs text-ink-muted">Site externe · La position AIS peut être ancienne ou indisponible.</p>
                </>
              ) : <p className="text-sm text-ink-muted">Lien AIS indisponible : IMO et MMSI non renseignés.</p>}
            </Panel>
            {report && (
              <Panel title="Historique des positions" bodyClassName="max-h-64 overflow-auto p-2">
                {vessel.positions.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={r.id === report.id}
                    onClick={() => setReportId(r === latest ? '' : r.id)}
                    className={cn('block w-full rounded-lg p-2 text-left text-sm hover:bg-navy-50', r.id === report.id && 'bg-action-50 font-semibold text-action-700')}
                  >
                    {utc(r.reportDateUtc)} · {isAis(r) ? 'AIS' : 'Noon Report'}
                    <span className="block text-xs text-ink-muted">{formatPosition(r.latitude, r.longitude)}</span>
                  </button>
                ))}
              </Panel>
            )}
          </div>
        </div>
      )}
    </>
  );
}
