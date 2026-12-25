'use client';

import { IMPACT_MARKUP } from '@/data/markup/impact';

/**
 * Interactive Impact Map (#explorer) tracing cart.js -> lineTotal() -> checkout.js / receipt.js.
 * Canvas & beam pulse rendering powered by controllers/network.js.
 */
export function ImpactSection() {
  return (
    <div
      style={{ display: 'contents' }}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: IMPACT_MARKUP }}
    />
  );
}
