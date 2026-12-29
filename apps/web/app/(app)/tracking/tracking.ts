import type { NoonValuesDto } from '@/components/noon/types';
import type { VesselDto } from '../vessels/vessel-form';

export type PositionReport = Pick<NoonValuesDto, 'reportDateUtc' | 'courseDeg' | 'speedKnots' | 'nextPort' | 'etaNextPort'> & {
  id: string;
  latitude: string;
  longitude: string;
};

export type TrackingDto = Pick<VesselDto, 'id' | 'name' | 'imoNumber' | 'mmsi'> & {
  noonReports: PositionReport[];
  ais: {
    state: 'DISABLED' | 'WAITING' | 'CHECKING' | 'NO_DATA' | 'OK' | 'ERROR';
    checkedAt?: string;
    position?: Omit<PositionReport, 'id'> | null;
  } | null;
};

export function withPositions({ noonReports, ...vessel }: TrackingDto) {
  const ais = vessel.ais?.position;
  const positions = ais
    ? [...noonReports, { ...ais, id: `ais-${ais.reportDateUtc}` }].sort((a, b) => Date.parse(b.reportDateUtc) - Date.parse(a.reportDateUtc))
    : noonReports;
  return { ...vessel, positions };
}

export type TrackedVessel = ReturnType<typeof withPositions>;

export function isAis(report: PositionReport) {
  return report.id.startsWith('ais-');
}

export function utc(iso: string) {
  return `${iso.slice(0, 16).replace('T', ' ')} UTC`;
}
