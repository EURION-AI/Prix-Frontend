import { SYMBOLS_MARKUP } from '@/data/markup/symbols';

/**
 * Shared inline SVG <defs> sprite used across the header, hero, cards, and footer.
 * Rendered once as a Server Component so zero JS is shipped for static icon definitions.
 */
export function PrixSymbols() {
  return (
    <div
      style={{ display: 'contents' }}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: SYMBOLS_MARKUP }}
    />
  );
}
