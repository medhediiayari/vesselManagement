'use client';

import * as RT from '@radix-ui/react-tabs';
import type { ReactNode } from 'react';
import { cn } from '@/lib/format';

export const Tabs = RT.Root;
export const TabsContent = RT.Content;

export function TabsList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <RT.List
      className={cn('flex max-w-full gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-panel [scrollbar-width:thin]', className)}
      aria-label="Sections"
    >
      {children}
    </RT.List>
  );
}

export function TabsTrigger({ value, children, count }: { value: string; children: ReactNode; count?: number | null }) {
  return (
    <RT.Trigger
      value={value}
      className="group inline-flex min-h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-sunken hover:text-navy focus-visible:-outline-offset-2 data-[state=active]:bg-action-50 data-[state=active]:font-semibold data-[state=active]:text-action-700"
    >
      {children}
      {typeof count === 'number' && (
        <span className="rounded bg-navy-50 px-1 text-2xs font-semibold tabular text-ink-muted group-data-[state=active]:bg-action-100 group-data-[state=active]:text-action-700">
          {count}
        </span>
      )}
    </RT.Trigger>
  );
}
