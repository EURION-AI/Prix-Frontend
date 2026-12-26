'use client';

import { FAQ_MARKUP } from '@/data/markup/faq';

/**
 * Searchable two-column FAQ section (#faq) with keyboard `/` shortcut and topic filters.
 * Filtering and animated SVG accents powered by controllers/experience.js & passages.js.
 */
export function FaqSection() {
  return (
    <div
      style={{ display: 'contents' }}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: FAQ_MARKUP }}
    />
  );
}
