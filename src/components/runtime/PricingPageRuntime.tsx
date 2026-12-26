'use client';

import { useEffect } from 'react';

/**
 * Lightweight runtime strictly for standalone subpages (e.g. /pricing).
 * Clears the pre-paint booting class and initializes the animated waterfront footer.
 * Theme toggle and mobile nav drawer are handled directly in React inside SiteHeader.
 */
export function PricingPageRuntime() {
  useEffect(() => {
    document.documentElement.classList.remove('booting');

    import('@/lib/controllers/horizon').then(({ initHorizon }) => {
      initHorizon();
    });
  }, []);

  return null;
}
