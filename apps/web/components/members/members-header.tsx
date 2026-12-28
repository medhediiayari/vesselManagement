'use client';

import * as DM from '@radix-ui/react-dropdown-menu';
import { ChevronDown, FileSpreadsheet, Plus, Settings2, UserRound, UsersRound } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page';
import { useSession } from '@/lib/session';

export function MembersHeader({ description, vesselId, onCreate }: { description: ReactNode; vesselId: string; onCreate: () => void }) {
  const { can, canAny, me } = useSession();
  const canCreate = can('members.create');
  const canImport = can('members.import');
  const links = [
    me.memberId && { href: '/members/me', label: 'Ma fiche', icon: UserRound },
    canAny('members.view', 'vessel_crew.assign') && { href: vesselId ? `/members/crew?vesselId=${vesselId}` : '/members/crew', label: 'Équipage par navire', icon: UsersRound },
    can('members.fields.manage') && { href: '/members/fields', label: 'Champs personnalisés', icon: Settings2 },
  ].filter(Boolean) as { href: string; label: string; icon: typeof UserRound }[];

  return (
    <PageHeader
      title="Marins & personnel"
      description={description}
      breadcrumb={[{ label: 'Accueil', href: '/' }, { label: 'Marins & personnel' }]}
      meta={links.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="inline-flex items-center gap-1.5 font-medium text-action hover:underline">
                <l.icon className="h-4 w-4" aria-hidden /> {l.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
      actions={
        (canCreate || canImport) && (
          <div className="flex shrink-0 rounded-lg">
            {canCreate && (
              <button
                type="button"
                onClick={onCreate}
                className="inline-flex h-10 items-center gap-2 rounded-l-lg bg-action px-4 text-base font-medium text-white hover:bg-action-700 [&:last-child]:rounded-r-lg"
              >
                <Plus className="h-4 w-4" aria-hidden /> Nouvelle fiche
              </button>
            )}
            {canImport && (
              <DM.Root>
                <DM.Trigger
                  className="inline-flex h-10 items-center gap-1.5 rounded-r-lg border-l border-white/25 bg-action px-2.5 text-white hover:bg-action-700 [&:first-child]:rounded-l-lg [&:first-child]:border-l-0 [&:first-child]:px-4"
                  aria-label="Autres façons d'ajouter des fiches"
                >
                  {!canCreate && <span className="text-base font-medium">Ajouter des fiches</span>}
                  <ChevronDown className="h-4 w-4" aria-hidden />
                </DM.Trigger>
                <DM.Portal>
                  <DM.Content align="end" sideOffset={6} className="z-50 min-w-[240px] rounded-lg bg-white p-1 shadow-pop">
                    <DM.Item asChild>
                      <Link href="/members/import" className="flex items-start gap-2.5 rounded-md px-3 py-2 text-sm outline-none data-[highlighted]:bg-navy-50">
                        <FileSpreadsheet className="mt-0.5 h-4 w-4 text-action" aria-hidden />
                        <span>
                          <span className="block font-medium text-ink">Importer un fichier Excel</span>
                          <span className="block text-xs text-ink-muted">Prévisualisation et contrôle des doublons</span>
                        </span>
                      </Link>
                    </DM.Item>
                  </DM.Content>
                </DM.Portal>
              </DM.Root>
            )}
          </div>
        )
      }
    />
  );
}
