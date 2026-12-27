import dynamic from 'next/dynamic';
import { PrixSymbols } from '@/components/brand/PrixSymbols';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { BootIntro } from '@/components/sections/BootIntro';
import { HeroSection } from '@/components/sections/HeroSection';
import { CompatBar } from '@/components/sections/CompatBar';
import { SectionAmbient } from '@/components/sections/SectionAmbient';
import { PrixRuntime } from '@/components/runtime/PrixRuntime';
import { DemoModal } from '@/components/runtime/DemoModal';

// Code-split below-the-fold sections into independent Next.js chunks (SSR preserved for instant SEO/LCP & DOM parity)
const WorkflowSection = dynamic(
  () => import('@/components/sections/WorkflowSection').then((m) => m.WorkflowSection),
  { ssr: true },
);
const FeaturesSection = dynamic(
  () => import('@/components/sections/FeaturesSection').then((m) => m.FeaturesSection),
  { ssr: true },
);
const ImpactSection = dynamic(
  () => import('@/components/sections/ImpactSection').then((m) => m.ImpactSection),
  { ssr: true },
);
const TestimonialsSection = dynamic(
  () => import('@/components/sections/TestimonialsSection').then((m) => m.TestimonialsSection),
  { ssr: true },
);
const SetupSection = dynamic(
  () => import('@/components/sections/SetupSection').then((m) => m.SetupSection),
  { ssr: true },
);
const PricingSection = dynamic(
  () => import('@/components/sections/PricingSection').then((m) => m.PricingSection),
  { ssr: true },
);
const FaqSection = dynamic(
  () => import('@/components/sections/FaqSection').then((m) => m.FaqSection),
  { ssr: true },
);
const ContactSection = dynamic(
  () => import('@/components/sections/ContactSection').then((m) => m.ContactSection),
  { ssr: true },
);
const SiteFooter = dynamic(
  () => import('@/components/layout/SiteFooter').then((m) => m.SiteFooter),
  { ssr: true },
);

export default function HomePage() {
  return (
    <>
      <PrixSymbols />
      <BootIntro />
      <SiteHeader />
      <main id="main">
        <div className="opening-scene">
          <div className="opening-frame">
            <HeroSection />
            <CompatBar />
          </div>
        </div>
        <div className="ambient-band">
          <SectionAmbient variant="workflow" />
          <WorkflowSection />
        </div>
        <div className="ambient-band">
          <FeaturesSection />
          <SectionAmbient variant="features" />
        </div>
        <div className="ambient-band">
          <SectionAmbient variant="impact" />
          <ImpactSection />
        </div>
        <div className="ambient-band">
          <SectionAmbient variant="testimonials" />
          <TestimonialsSection />
        </div>
        <div className="ambient-band">
          <SetupSection />
          <SectionAmbient variant="setup" />
        </div>
        <div className="ambient-band">
          <PricingSection />
          <SectionAmbient variant="pricing" />
        </div>
        <FaqSection />
        <ContactSection />
      </main>
      <SiteFooter />
      <DemoModal />
      <PrixRuntime />
    </>
  );
}
