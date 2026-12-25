import type { Metadata } from 'next';
import { PrixSymbols } from '@/components/brand/PrixSymbols';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { PricingSection } from '@/components/sections/PricingSection';
import { PricingPageRuntime } from '@/components/runtime/PricingPageRuntime';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'Compare PRIX plans for AI code review on GitHub — Free, Starter, Pro, Pro+, and Team with transparent 30% monthly AI budget caps.',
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
