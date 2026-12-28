'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { ChevronRight, Search, UserCircle2 } from 'lucide-react';
import { NAV } from '@/components/shell/nav';
import { cn } from '@/lib/format';

/** Zone 1 de page : titre + contexte + actions (CDC V1 §2.3). */
export function PageHeader({
  title,
  description,
  actions,
  breadcrumb,
  meta,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: { label: string; href?: string }[];
  meta?: ReactNode;
}) {
  const pathname = usePathname();
  const item = NAV.flatMap((group) => group.items).find(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  const Icon = pathname === '/account' ? UserCircle2 : pathname === '/search' ? Search : item?.icon;
  return (
    <header className="mb-6">
      {breadcrumb && breadcrumb.length > 0 && (
        <nav aria-label="Fil d'Ariane" className="mb-3 flex flex-wrap items-center gap-1.5 text-sm text-ink-muted [overflow-wrap:anywhere]">
          {breadcrumb.map((b, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3 w-3 text-ink-soft" aria-hidden />}
              {b.href ? (
                <Link href={b.href} className="hover:text-action hover:underline">
                  {b.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-ink">{b.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-[1_1_26rem] items-start gap-3 sm:gap-4">
          {Icon && typeof title === 'string' && (
            <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-xl bg-action-100 text-action-700 sm:grid">
              <Icon className="h-6 w-6" strokeWidth={1.8} aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-xl font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{title}</h1>
            {description && <p className="mt-1 max-w-3xl text-ink-muted">{description}</p>}
            {meta && <div className="mt-2.5 flex flex-wrap items-center gap-2">{meta}</div>}
          </div>
        </div>
        {actions && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/** Zone 2 : barre de filtres. */
export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('filter-bar', className)} role="search">
      {children}
    </div>
  );
}

export function Panel({
  title,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn('panel', className)}>
      {(title || actions) && (
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-line px-4 py-3">
          {title && <h2 className="min-w-0 text-md font-semibold leading-6 [overflow-wrap:anywhere]">{title}</h2>}
          {actions && <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}

/** Liste clé/valeur dense pour fiches détail. */
export function DefinitionGrid({ items, columns = 2 }: { items: [string, ReactNode][]; columns?: 2 | 3 | 4 }) {
  const cols = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' }[columns];
  return (
    <dl className={cn('grid grid-cols-1 gap-x-6 gap-y-3', cols)}>
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs text-ink-muted">{k}</dt>
          <dd className="mt-0.5 break-words text-sm font-medium text-ink">{v ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
