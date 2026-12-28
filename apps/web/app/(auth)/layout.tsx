import type { ReactNode } from 'react';
import { CargoScene } from '@/components/dashboard/cargo-scene';
import { AmcMark } from '@/components/shell/brand';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-white lg:grid lg:grid-cols-2 lg:p-4">
      <aside className="relative isolate flex min-h-32 flex-col justify-between overflow-hidden bg-[#092f49] p-6 text-white sm:p-9 lg:rounded-2xl lg:p-12">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
          <CargoScene className="absolute right-0 top-0 h-full w-auto max-w-none lg:right-1/2 lg:top-[39%] lg:h-auto lg:w-[156%] lg:translate-x-[32%] lg:-translate-y-1/2" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#092f49] via-[#092f49]/60 lg:bg-[linear-gradient(#092f49_7%,transparent_29%,transparent_45%,#092f49_71%)]" />
        </div>
        <div className="relative flex items-center gap-3">
          <AmcMark className="h-11 w-11" />
          <div className="leading-tight">
            <p className="text-md font-semibold">Africa Marine Company</p>
            <p className="text-sm text-teal-100">Plateforme maritime</p>
          </div>
        </div>
        <div className="mt-[44vh] hidden lg:block">
          <div className="mb-5 h-1 w-12 rounded bg-teal" aria-hidden />
          <p className="max-w-lg text-2xl font-semibold leading-tight tracking-tight xl:text-[36px]">Flotte, équipages, certificats et opérations, à bord comme à terre.</p>
          <p className="mt-4 max-w-md text-base text-white/80">
            Accès réservé au personnel AMC. Chaque action est contrôlée selon vos droits et votre périmètre navire, et journalisée.
          </p>
        </div>
        <p className="mt-8 hidden text-xs text-teal-100/80 lg:block">
          Plateforme maritime AMC — version 1.0
        </p>
      </aside>
      <main className="flex flex-1 items-start justify-center px-6 py-12 sm:items-center">
        <div className="w-full max-w-[400px] [&_.input]:h-12 [&_button[type=submit]]:min-h-12 [&_h1]:text-2xl [&_h1]:tracking-tight">
          {children}
          <p className="mt-8 border-t border-line pt-4 text-xs text-ink-muted lg:hidden">Accès réservé au personnel AMC. Chaque action est contrôlée selon vos droits et journalisée.</p>
        </div>
      </main>
    </div>
  );
}
