import type { ReactNode } from 'react';
import { PrixSymbols } from '@/components/brand/PrixSymbols';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <PrixSymbols />
      <SiteHeader subpage />
      <main id="main" className="app-shell">
        {children}
      </main>
      <SiteFooter subpage />
    </>
  );
}
