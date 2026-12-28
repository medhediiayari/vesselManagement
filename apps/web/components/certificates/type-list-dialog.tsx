'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useId, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ApiError, api, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { Field, Select, TextField } from '@/components/ui/field';
import { certKeys } from './lib';
import { useCertificateCategories } from './tree';
import type { CertificateTypeDto, SubjectKind } from './types';

const NEW_CATEGORY = '__new__';
const fold = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

/** Code technique (obligatoire et unique) déduit du nom ; modifiable ensuite dans Configuration. */
function codeFor(name: string, taken: Set<string>): string {
  const slug = fold(name).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30);
  const base = slug.length >= 2 ? slug : `TYPE_${slug || '1'}`;
  let code = base;
  for (let i = 2; taken.has(code); i++) code = `${base}_${i}`;
  return code;
}

/**
 * Ajout / retrait de types et de catégories sans quitter la saisie d'un certificat. Les réglages
 * d'un nouveau type (politique de rappel, document requis) sont repris d'un type voisin, afin que
 * ses certificats déclenchent bien les alertes d'échéance.
 */
export function TypeListDialog({
  subjectKind,
  onClose,
  onAdded,
  onRemoved,
}: {
  subjectKind: SubjectKind;
  onClose: () => void;
  onAdded: (typeId: string) => void;
  onRemoved: (typeId: string) => void;
}) {
  const { can } = useSession();
  const qc = useQueryClient();
  const canDeleteCategory = can('certificates.categories.manage');
  const types = useQuery({
    queryKey: [...certKeys.types, 'all'],
    queryFn: () => api.get<CertificateTypeDto[]>('/certificate-types'),
  });
  const categories = useCertificateCategories();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<{ kind: 'type' | 'category'; id: string; name: string } | null>(null);
  const categoryId = useId();

  const ofKind = useMemo(() => (types.data ?? []).filter((t) => t.subjectKind === subjectKind), [types.data, subjectKind]);
  // Catégories de ce titulaire, plus celles qui n'ont encore aucun type
  const groups = useMemo(
    () =>
      (categories.data ?? [])
        .filter((c) => c.typeCount === 0 || c.subjectKinds.includes(subjectKind))
        .map((c) => ({ ...c, types: ofKind.filter((t) => t.isActive && t.category === c.name) })),
    [categories.data, ofKind, subjectKind],
  );
  const loadError = types.error ?? categories.error;
  const ready = !!types.data && !!categories.data;

  const refresh = () =>
    Promise.all([certKeys.types, certKeys.categories, certKeys.list].map((queryKey) => qc.invalidateQueries({ queryKey })));

  async function add(e: FormEvent) {
    e.preventDefault();
    if (busy || !types.data) return;
    const typeName = name.trim();
    const cat = (category === NEW_CATEGORY ? newCategory : category).trim();
    const same = ofKind.filter((t) => fold(t.name) === fold(typeName));
    const local: Record<string, string> = {};
    if (typeName.length < 2) local.name = '2 caractères minimum';
    else if (same.some((t) => t.isActive)) local.name = 'Ce type est déjà dans la liste';
    if (cat.length < 2) local[category === NEW_CATEGORY ? 'newCategory' : 'category'] = category === NEW_CATEGORY ? '2 caractères minimum' : 'Choisissez une catégorie';
    setErrors(local);
    if (Object.keys(local).length) return;

    setBusy(true);
    try {
      let saved: CertificateTypeDto;
      if (same[0]) {
        // Type retiré auparavant : remis dans la liste avec ses réglages
        saved = await api.patch<CertificateTypeDto>(`/certificate-types/${same[0].id}`, { isActive: true, category: cat });
      } else {
        const model = ofKind.find((t) => t.isActive && t.category === cat) ?? ofKind.find((t) => t.isActive && t.reminderPolicyId) ?? ofKind[0];
        saved = await api.post<CertificateTypeDto>('/certificate-types', {
          code: codeFor(typeName, new Set(types.data.map((t) => t.code))),
          name: typeName,
          subjectKind,
          category: cat,
          reminderPolicyId: model?.reminderPolicyId ?? null,
          requiresDocument: model?.requiresDocument ?? false,
        });
      }
      await refresh();
      toast.success(same[0] ? `« ${saved.name} » est de nouveau proposé` : `« ${saved.name} » ajouté à la liste`);
      onAdded(saved.id);
      onClose();
    } catch (err) {
      const fields = err instanceof ApiError ? err.fieldErrors : {};
      setErrors({ ...fields, form: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!removing) return;
    if (removing.kind === 'category') {
      await api.delete(`/certificate-categories/${removing.id}`);
      if (category === removing.name) setCategory('');
      toast.success(`Catégorie « ${removing.name} » supprimée`);
    } else {
      await api.delete(`/certificate-types/${removing.id}`);
      onRemoved(removing.id);
      toast.success(`« ${removing.name} » retiré de la liste`);
    }
    await refresh();
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && !busy && onClose()}
      title={`Types de certificat ${subjectKind === 'VESSEL' ? 'navire' : 'marin'}`}
      description="La liste est commune à tous les utilisateurs. Un type ajouté reste proposé pour les prochains certificats."
      footer={
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          Fermer
        </Button>
      }
    >
      {loadError ? (
        <p role="alert" className="text-sm text-danger">
          {errorMessage(loadError)}
        </p>
      ) : !ready ? (
        <p className="text-sm text-ink-muted">Chargement…</p>
      ) : (
        <div className="space-y-5">
          <form noValidate onSubmit={add} className="space-y-3">
            <h3 className="text-sm font-semibold text-navy">Ajouter un type</h3>
            {errors.form && (
              <p role="alert" className="rounded-md border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger">
                {errors.form}
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Nom du type" required value={name} onChange={(e) => setName(e.target.value)} error={errors.name} maxLength={200} />
              <Field label="Catégorie" required htmlFor={categoryId} error={errors.category}>
                <Select id={categoryId} value={category} invalid={!!errors.category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">Choisir une catégorie…</option>
                  {groups.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  <option value={NEW_CATEGORY}>+ Nouvelle catégorie…</option>
                </Select>
              </Field>
              {category === NEW_CATEGORY && (
                <div className="sm:col-start-2">
                  <TextField label="Nom de la nouvelle catégorie" required autoFocus value={newCategory} onChange={(e) => setNewCategory(e.target.value)} error={errors.newCategory} maxLength={60} />
                </div>
              )}
            </div>
            <Button type="submit" loading={busy}>
              <Plus className="h-4 w-4" aria-hidden /> Ajouter et sélectionner
            </Button>
          </form>

          <section className="space-y-3 border-t border-line pt-4">
            <h3 className="text-sm font-semibold text-navy">Liste actuelle</h3>
            {groups.map((c) => (
              <div key={c.name}>
                <div className="flex min-h-8 items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-ink-muted">{c.name}</h4>
                  {canDeleteCategory && c.id && c.typeCount === 0 && (
                    <RemoveButton label={`Supprimer la catégorie ${c.name}`} onClick={() => setRemoving({ kind: 'category', id: c.id!, name: c.name })} />
                  )}
                </div>
                {c.types.length ? (
                  <ul className="divide-y divide-line border-y border-line">
                    {c.types.map((t) => (
                      <li key={t.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                        <span className="min-w-0 [overflow-wrap:anywhere]">{t.name}</span>
                        <RemoveButton label={`Retirer le type ${t.name}`} onClick={() => setRemoving({ kind: 'type', id: t.id, name: t.name })} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-ink-muted">{c.typeCount ? 'Aucun type proposé (types retirés, encore utilisés par des certificats).' : 'Catégorie vide.'}</p>
                )}
              </div>
            ))}
          </section>
        </div>
      )}

      {removing && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setRemoving(null)}
          title={removing.kind === 'type' ? `Retirer « ${removing.name} » ?` : `Supprimer la catégorie « ${removing.name} » ?`}
          description={
            removing.kind === 'type'
              ? 'Il ne sera plus proposé à la création. Les certificats existants de ce type sont conservés et restent renouvelables ; un type jamais utilisé est supprimé définitivement.'
              : 'Aucun type n’utilise cette catégorie.'
          }
          confirmLabel={removing.kind === 'type' ? 'Retirer' : 'Supprimer'}
          tone="danger"
          onConfirm={remove}
        />
      )}
    </Dialog>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-danger-bg hover:text-danger focus-visible:outline-2 focus-visible:outline-action"
    >
      <Trash2 className="h-4 w-4" aria-hidden />
    </button>
  );
}
