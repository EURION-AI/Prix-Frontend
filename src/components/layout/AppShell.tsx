import type { ReactNode } from 'react';
import { PrixSymbols } from '@/components/brand/PrixSymbols';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SectionAmbient, type AmbientVariant } from '@/components/sections/SectionAmbient';

export function AppShell({
  children,
  ambient,
}: {
  children: ReactNode;
  ambient?: AmbientVariant;
}) {
  return (
    <>
      <PrixSymbols />
      <SiteHeader subpage />
      <main id="main" className="app-shell">
        {ambient && <SectionAmbient variant={ambient} />}
        {children}
      </main>
      <SiteFooter subpage />
    </>
  );
}
