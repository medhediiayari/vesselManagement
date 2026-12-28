import { PdfService } from '../documents/pdf.service';
import { CONSUMPTION_BASIS_LABELS, NOON_SECTIONS, NoonSnapshot, SnapshotValue, formatUtcOffset } from './noon.logic';

function fmtValue(kind: string, v: SnapshotValue, unit?: string, key?: string): string | null {
  if (v === null || v === '') return null;
  if (kind === 'datetime') return `${String(v).slice(0, 16).replace('T', ' ')} UTC`;
  if (key === 'utcOffsetMinutes') return formatUtcOffset(Number(v));
  if (key === 'windForceBeaufort') return `${v} Bft`;
  return unit ? `${v} ${unit}` : String(v);
}

/**
 * PDF lisible du Noon Report en 7 sections (CDC §8.3), généré depuis le snapshot FIGÉ de la
 * révision : régénérer le PDF d'une révision produit toujours le même contenu métier.
 */
export function renderNoonPdf(pdf: PdfService, s: NoonSnapshot, opts: { reason?: string | null }): Promise<Buffer> {
  const general = s.sections.general;
  const reportUtc = general.reportDateUtc ? `${String(general.reportDateUtc).slice(0, 16).replace('T', ' ')} UTC` : '—';
  const stamp = String(general.reportDateUtc ?? '').slice(0, 16).replace(/[-:T]/g, '');
  // Bandeau sur une ligne : voyage abrégé, texte intégral en section 1
  const voyage = s.voyage.reference.length > 40 ? `${s.voyage.reference.slice(0, 39)}…` : s.voyage.reference;
  return pdf.render(
    {
      title: `${String(general.reportType ?? 'NOON')} Report`,
      subtitle: `${s.vessel.name}${s.vessel.imoNumber ? ` — IMO ${s.vessel.imoNumber}` : ''} — Voyage ${voyage}`,
      reference: `${s.vessel.code}-NR-${stamp} rév. ${s.revisionNo}`,
      meta: [
        ['Date du rapport (UTC)', reportUtc],
        ['Heure locale du bord', s.reportDateLocal || '—'],
        ['Révision', `${s.revisionNo} — ${s.revisionNo > 1 ? 'correction' : 'originale'}`],
      ],
      author: s.author.displayName,
    },
    (b) => {
      for (const section of NOON_SECTIONS) {
        b.section(section.title, section.index);
        const values = s.sections[section.key] ?? {};
        if (section.key === 'general') {
          b.fields(
            [
              ['Vessel', s.vessel.name],
              ['IMO', s.vessel.imoNumber],
              ['Voyage', s.voyage.reference],
              ['Local date / time', s.reportDateLocal || null],
            ],
            2,
          );
        }
        // Voyage : déjà affiché dans l'en-tête de la section 1
        const short = section.fields.filter((f) => !f.long && f.key !== 'voyageRef');
        const long = section.fields.filter((f) => f.long);
        if (short.length) {
          b.fields(
            short.map((f) => [f.label, fmtValue(f.kind, values[f.key] ?? null, f.unit, f.key)] as [string, string | null]),
            section.key === 'positionWeather' || section.key === 'engineFuel' ? 3 : 2,
          );
        }
        for (const f of long) b.paragraph(f.label, (values[f.key] as string | null) ?? null);
        if (section.key === 'engineFuel') {
          // Base de consommation : seulement sur les révisions figées qui la portent encore
          const basis = values.consumptionBasis ? `Base de consommation déclarée : ${CONSUMPTION_BASIS_LABELS[String(values.consumptionBasis)] ?? '—'}. ` : '';
          b.note(`${basis}Valeurs saisies telles quelles : aucun cumul calculé automatiquement.`);
        }
      }
      if (opts.reason) {
        b.section('Correction');
        b.paragraph('Motif de la correction', opts.reason);
      }
      b.signatures([
        { label: 'Master', name: (general.masterName as string | null) ?? null, date: s.reportDateLocal || null },
        { label: s.revisionNo > 1 ? 'Corrigé par' : 'Soumis par', name: s.author.displayName, date: `${s.frozenAt.slice(0, 16).replace('T', ' ')} UTC` },
      ]);
      b.note(
        `Révision ${s.revisionNo} figée : toute correction ultérieure fait l’objet d’une nouvelle révision sans remplacer l’originale (CDC §8.3). ` +
          'Attribution et horodatage plateforme — pas de signature cryptographique en V1.',
      );
    },
  );
}
