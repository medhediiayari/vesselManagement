'use client';

import * as DM from '@radix-ui/react-dropdown-menu';
import * as Dialog from '@radix-ui/react-dialog';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, ChevronDown, LogOut, Menu, Search, Ship, UserCircle2, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { cn, initials } from '@/lib/format';
import { useSession } from '@/lib/session';
import { ReferenceDatalists } from '@/components/amc/reference-lists';
import { VesselPicker } from '@/components/amc/vessel-picker';
import { AmcMark } from './brand';
import { NAV } from './nav';
import { WatchClock } from './watch-clock';

const pinnedGroups = NAV.filter((group) => group.items.some((item) => item.href === '/' || item.href === '/admin/users'));
const adminNav = [...pinnedGroups, ...NAV.filter((group) => !pinnedGroups.includes(group))];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { canAny, me } = useSession();
  const fleetCount = me.accessibleVessels.length;
  const groups = canAny('users.view', 'audit.view.admin', 'settings.manage') ? adminNav : NAV;
  return (
    <nav aria-label="Navigation principale" className="flex h-full flex-col border-r border-line bg-white text-navy">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-4 max-lg:pr-12">
        <AmcMark className="h-10 w-10" />
        <div className="min-w-0 leading-tight">
          <p className="truncate font-semibold">Africa Marine Company</p>
          <p className="text-xs font-medium text-action">Plateforme maritime</p>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 [scrollbar-color:#c3ced8_transparent] [scrollbar-width:thin]">
        {onNavigate && <div className="mt-4 md:hidden"><GlobalSearch onNavigate={onNavigate} /></div>}
        {groups.map((group) => {
          const items = group.items.filter((i) => !i.anyOf || canAny(...i.anyOf));
          if (!items.length) return null;
          return (
            <details key={group.label} className="group mt-3" open>
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-3 py-2 text-2xs font-semibold uppercase tracking-[0.09em] text-ink-muted hover:text-action [&::-webkit-details-marker]:hidden">
                {group.label}
                <ChevronDown className="h-3.5 w-3.5 -rotate-90 transition-transform group-open:rotate-0" aria-hidden />
              </summary>
              <ul>
                {items.map((item) => {
                  const active = item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium leading-5 transition-colors',
                          active ? 'bg-action font-semibold text-white' : 'text-ink-muted hover:bg-action-50 hover:text-action',
                        )}
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
      {/* Périmètre effectif : rappel permanent de ce que l'utilisateur est autorisé à voir */}
      <div className="shrink-0 border-t border-line bg-surface-sunken px-5 py-4">
        <p className="text-2xs font-semibold uppercase tracking-[0.08em] text-ink-muted">Périmètre</p>
        <p className="mt-1 flex items-center gap-1.5 text-xs">
          <Ship className="h-3.5 w-3.5 text-teal" aria-hidden />
          {me.vesselScope === 'ALL_FLEET' ? 'Toute la flotte' : 'Navires affectés'}
          <span className="tabular text-ink-muted">· {fleetCount} navire{fleetCount > 1 ? 's' : ''}</span>
        </p>
      </div>
    </nav>
  );
}

function NotificationBell() {
  const q = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => api.get<{ unread: number; urgent: number }>('/notifications/unread-count'),
    refetchInterval: 60_000,
  });
  const unread = q.data?.unread ?? 0;
  const urgent = q.data?.urgent ?? 0;
  return (
    <Link
      href="/notifications"
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-navy-50 hover:text-ink"
      aria-label={`Notifications : ${unread} non lue(s)${urgent ? `, dont ${urgent} urgente(s)` : ''}`}
    >
      <Bell className="h-5 w-5" aria-hidden />
      {unread > 0 && (
        <span
          className={cn(
            'absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full px-1 text-center text-[11px] font-semibold leading-[18px] text-white',
            urgent ? 'bg-danger' : 'bg-action',
          )}
        >
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  );
}

function GlobalSearch({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim().length >= 2) {
          router.push(`/search?q=${encodeURIComponent(q.trim())}`);
          onNavigate?.();
        }
      }}
    >
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
      <input
        className="input border-transparent bg-canvas pl-9"
        type="search"
        minLength={2}
        placeholder="Rechercher navire, marin, PR, BC, voyage…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Recherche globale"
      />
    </form>
  );
}

function UserMenu() {
  const { me } = useSession();
  const qc = useQueryClient();
  const router = useRouter();
  return (
    <DM.Root>
      <DM.Trigger className="inline-flex h-11 items-center gap-2.5 rounded-lg px-1 hover:bg-navy-50 lg:pr-2" aria-label="Menu du compte">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">
          {initials(me.displayName)}
        </span>
        <span className="hidden max-w-[145px] text-left lg:block">
          <span className="block truncate text-sm font-semibold text-navy">{me.displayName}</span>
          <span className="block truncate text-xs text-ink-muted">{me.roles.map((role) => role.name).join(', ')}</span>
        </span>
        <ChevronDown className="hidden h-4 w-4 text-ink-muted lg:block" aria-hidden />
      </DM.Trigger>
      <DM.Portal>
        <DM.Content align="end" sideOffset={6} className="z-50 min-w-[240px] rounded-lg bg-white p-1 shadow-pop">
          <div className="px-3 py-2">
            <p className="text-sm font-semibold text-navy">{me.displayName}</p>
            <p className="text-xs text-ink-muted">{me.roles.map((r) => r.name).join(', ') || 'Aucun rôle'}</p>
          </div>
          <DM.Separator className="my-1 h-px bg-line" />
          <DM.Item asChild>
            <Link href="/account" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm outline-none data-[highlighted]:bg-navy-50">
              <UserCircle2 className="h-4 w-4" aria-hidden /> Mon compte et mes sessions
            </Link>
          </DM.Item>
          <DM.Item
            onSelect={async () => {
              try {
                await api.post('/auth/logout');
              } finally {
                qc.clear();
                router.replace('/login');
              }
            }}
            className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-danger outline-none data-[highlighted]:bg-danger-bg"
          >
            <LogOut className="h-4 w-4" aria-hidden /> Se déconnecter
          </DM.Item>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();
  useEffect(() => setDrawer(false), [pathname]);

  return (
    <div className="flex min-h-screen">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Aller au contenu
      </a>
      <aside className="fixed inset-y-0 left-0 hidden w-[248px] lg:block">
        <Sidebar />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white px-4 max-[360px]:gap-1 max-[360px]:px-2 lg:px-6">
          <Dialog.Root open={drawer} onOpenChange={setDrawer}>
            <Dialog.Trigger className="rounded-lg p-1.5 text-ink-muted hover:bg-navy-50 lg:hidden" aria-label="Ouvrir la navigation">
              <Menu className="h-5 w-5" />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-navy-950/50 backdrop-blur-sm" />
              <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-[min(304px,94vw)]" aria-describedby={undefined}>
                <Dialog.Title className="sr-only">Navigation</Dialog.Title>
                <Dialog.Close className="absolute right-3 top-4 rounded-lg p-1.5 text-navy hover:bg-navy-50" aria-label="Fermer la navigation">
                  <X className="h-5 w-5" />
                </Dialog.Close>
                <Sidebar onNavigate={() => setDrawer(false)} />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <div className="mr-auto hidden min-w-0 max-w-sm flex-1 md:block"><GlobalSearch /></div>
          <VesselPicker />
          <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
            <WatchClock />
            <NotificationBell />
            <UserMenu />
          </div>
        </header>
        <main id="contenu" className="w-full min-w-0 flex-1 px-4 py-6 lg:px-6">
          {children}
        </main>
        <ReferenceDatalists />
      </div>
    </div>
  );
}
