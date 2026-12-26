'use client';

import { FEATURES_MARKUP } from '@/data/markup/features';

/**
 * Repository rules & remedy PR feature band (#features).
 * Preserves tilted lime/coral/gradient-bordered highlights and SVG branch diagrams.
 */
export function FeaturesSection() {
  return (
    <div
      style={{ display: 'contents' }}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: FEATURES_MARKUP }}
    />
  );
}
