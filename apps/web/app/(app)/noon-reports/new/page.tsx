'use client';

import { useQuery } from '@tanstack/react-query';
import { Anchor } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { ApiError, api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { PageHeader, Panel } from '@/components/ui/page';
import { EmptyState, Forbidden, LoadingBlock } from '@/components/ui/states';
import {
  REPORT_TYPE_LABELS,
  UTC_OFFSET_OPTIONS,
  checkUtcOffset,
  formatUtcOffset,
  localFromUtc,
  offsetForTimeZone,
  utcFromLocal,
} from '@/components/noon/lib';
import type { NoonReportDetail } from '@/components/noon/types';
import { FormError } from '@/components/voyages/common';

/** Heure locale « HH:mm » du bord pour la date locale du jour -> UTC (saisie). */
function defaultUtc(offset: number, hhmm: string): string {
  const localToday = new Date(Date.now() + offset * 60_000).toISOString().slice(0, 10);
  return utcFromLocal(`${localToday}T${hhmm}`, offset);
}

/** Navires vendus ou inactifs : aucun rapport possible (contrôlé aussi par l'API). */
const CLOSED_VESSEL_STATUSES = ['SOLD', 'INACTIVE'];

function CreateForm({ initialVesselId }: { initialVesselId: string | null }) {
  const router = useRouter();
  const { me, currentVessel } = useSession();
  const vessels = me.accessibleVessels.filter((v) => !CLOSED_VESSEL_STATUSES.includes(v.status));
  const [chosenId, setChosenId] = useState(initialVesselId ?? currentVessel?.id ?? '');
  const vessel = vessels.find((v) => v.id === chosenId) ?? (vessels.length === 1 ? vessels[0] : null);
  // Fuseau du navire : simple aide à la saisie, le formulaire reste utilisable sans lui
  const details = useQuery({
    queryKey: ['vessel', vessel?.id, 'timezone'],
    queryFn: () => api.get<{ timezone: string | null }>(`/vessels/${vessel!.id}`),
    enabled: !!vessel,
    retry: false,
  });
  const tz = details.data?.timezone ?? null;
  const tzOffset = useMemo(() => offsetForTimeZone(tz), [tz]);
  const [reportType, setReportType] = useState('NOON');
  const [offset, setOffset] = useState<string>('');
  const [offsetTouched, setOffsetTouched] = useState(false);
  const [dateUtc, setDateUtc] = useState('');
  const [dateTouched, setDateTouched] = useState(false);
  const [voyageRef, setVoyageRef] = useState('');
  const [masterName, setMasterName] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  // Décalage par défaut : fuseau du navire (modifiable), puis date = midi local du jour
  useEffect(() => {
    if (!details.isLoading && !offsetTouched) setOffset(String(tzOffset ?? 0));
  }, [details.isLoading, tzOffset, offsetTouched]);
  useEffect(() => {
    if (offset === '' || dateTouched) return;
    const o = Number(offset);
    if (reportType === 'NOON') setDateUtc(defaultUtc(o, '12:00'));
    else if (reportType === 'MIDNIGHT') setDateUtc(defaultUtc(o, '00:00'));
    else setDateUtc(new Date().toISOString().slice(0, 16));
  }, [offset, reportType, dateTouched]);

  if (!vessels.length) return <EmptyState title="Aucun navire en service dans votre périmètre" description="Un Noon Report se rattache à un navire en service." />;
  const o = Number(offset || 0);
  const offsetErr = offset === '' ? null : checkUtcOffset(o);
  const future = dateUtc && new Date(`${dateUtc}:00Z`).getTime() > Date.now() + 24 * 3_600_000;
  const duplicateId =
    error instanceof ApiError && error.code === 'DUPLICATE' && error.details && typeof error.details === 'object' ? (error.details as { existingId?: string }).existingId : undefined;

  async function create() {
    if (!vessel) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<NoonReportDetail>('/noon-reports', {
        vesselId: vessel.id,
        voyageRef: voyageRef.trim(),
        reportType,
        reportDateUtc: `${dateUtc}:00Z`,
        utcOffsetMinutes: o,
        ...(masterName.trim() ? { masterName: masterName.trim() } : {}),
      });
      router.replace(`/noon-reports/${r.id}`);
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {vessels.length > 1 ? (
        <Panel>
          <Field label="Navire" required htmlFor="nr-vessel" hint={tz ? `Fuseau ${tz}` : undefined}>
            <Select id="nr-vessel" value={vessel?.id ?? ''} onChange={(e) => setChosenId(e.target.value)}>
              <option value="">Choisir un navire…</option>
              {vessels.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                  {v.imoNumber ? ` — IMO ${v.imoNumber}` : ''}
                </option>
              ))}
            </Select>
          </Field>
        </Panel>
      ) : (
        vessel && (
          <Panel>
            <div className="flex flex-wrap items-center gap-3">
              <Anchor className="h-5 w-5 text-teal-700" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-navy">
                  {vessel.name}
                  {vessel.imoNumber ? <span className="font-normal text-ink-muted"> · IMO {vessel.imoNumber}</span> : null}
                </p>
                {tz && <p className="text-sm text-ink-muted">Fuseau {tz}</p>}
              </div>
            </div>
          </Panel>
        )
      )}
      <Panel title="1. General Information — création du brouillon">
        <FormError error={error} />
        {duplicateId && (
          <p className="mb-3 text-sm">
            <Link href={`/noon-reports/${duplicateId}`} className="font-medium text-action hover:underline">
              Ouvrir le rapport existant
            </Link>
          </p>
        )}
        <div className="space-y-4">
          <fieldset>
            <legend className="field-label">
              Type de rapport<span className="ml-0.5 text-danger" aria-hidden>*</span>
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(REPORT_TYPE_LABELS).map(([value, label]) => (
                <label key={value} className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${reportType === value ? 'border-action bg-action-50 font-medium' : 'border-line-strong'}`}>
                  <input type="radio" name="reportType" value={value} checked={reportType === value} onChange={() => setReportType(value)} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Décalage horaire du bord" required htmlFor="nr-offset" error={offsetErr ?? undefined} hint={tzOffset !== null ? `Fuseau du navire : ${formatUtcOffset(tzOffset)}` : 'Fuseau du navire non renseigné'}>
              <Select id="nr-offset" value={offset} onChange={(e) => {
                setOffsetTouched(true);
                setOffset(e.target.value);
              }}>
                {UTC_OFFSET_OPTIONS.map((x) => (
                  <option key={x} value={String(x)}>
                    {formatUtcOffset(x)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Date / heure du rapport (UTC)" required htmlFor="nr-utc" error={future ? 'Date du rapport dans le futur' : undefined}>
              <Input
                id="nr-utc"
                type="datetime-local"
                className="tabular"
                value={dateUtc}
                onChange={(e) => {
                  setDateTouched(true);
                  setDateUtc(e.target.value);
                }}
              />
            </Field>
            <Field label="Heure locale du bord" htmlFor="nr-local" hint="Modifier l’une met l’autre à jour.">
              <Input
                id="nr-local"
                type="datetime-local"
                className="tabular"
                value={localFromUtc(dateUtc, o)}
                onChange={(e) => {
                  const u = utcFromLocal(e.target.value, o);
                  if (u) {
                    setDateTouched(true);
                    setDateUtc(u);
                  }
                }}
              />
            </Field>
          </div>
          <Field label="Voyage" required htmlFor="nr-voyage" hint="Saisie libre : numéro, ports… Ex. Gabès – Varna">
            <Input id="nr-voyage" value={voyageRef} onChange={(e) => setVoyageRef(e.target.value)} maxLength={200} />
          </Field>
          <Field label="Master" htmlFor="nr-master" hint={<button type="button" className="text-action hover:underline" onClick={() => setMasterName(me.displayName)}>Utiliser mon nom ({me.displayName})</button>}>
            <Input id="nr-master" value={masterName} onChange={(e) => setMasterName(e.target.value)} maxLength={200} />
          </Field>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" onClick={() => router.back()}>
            Annuler
          </Button>
          <Button onClick={create} loading={busy} disabled={!vessel || !dateUtc || !voyageRef.trim() || !!offsetErr || !!future || offset === ''}>
            Créer le brouillon
          </Button>
        </div>
        <p className="mt-2 text-xs text-ink-muted">Les 7 sections se complètent ensuite avec enregistrement automatique.</p>
      </Panel>
    </div>
  );
}

function NewNoonReport() {
  const sp = useSearchParams();
  const { can } = useSession();
  if (!can('noon.create')) return <Forbidden message="La saisie d’un Noon Report requiert la permission noon.create (Master ou délégation explicite)." />;
  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Noon Reports', href: '/noon-reports' }, { label: 'Nouveau' }]}
        title="Nouveau Noon Report"
        description="Formulaire AMC en 7 sections. Heure locale du bord et UTC enregistrées."
      />
      <CreateForm initialVesselId={sp.get('vesselId')} />
    </>
  );
}

export default function NewNoonReportPage() {
  return (
    <Suspense fallback={<LoadingBlock rows={6} />}>
      <NewNoonReport />
    </Suspense>
  );
}
