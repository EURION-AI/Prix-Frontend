import type { Metadata } from 'next';
import { PrixSymbols } from '@/components/brand/PrixSymbols';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { PricingSection } from '@/components/sections/PricingSection';
import { PricingPageRuntime } from '@/components/runtime/PricingPageRuntime';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'Compare PRIX plans for GitHub Actions AI code review — start free with open-source BYO key or explore Team and Business managed tiers.',
  alternates: { canonical: '/pricing' },
};

export default function PricingPage() {
  return (
    <>
      <PrixSymbols />
      <SiteHeader subpage />
      <main id="main">
        <PricingSection standalone />
      </main>
      <SiteFooter subpage />
      <PricingPageRuntime />
    </>
  );
}
