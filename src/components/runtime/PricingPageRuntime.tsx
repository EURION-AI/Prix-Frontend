'use client';

import { useLayoutEffect } from 'react';
import { createRuntimeScope } from '@/lib/controllers/runtimeScope';

/**
 * Lightweight runtime strictly for standalone subpages (e.g. /pricing).
 * Clears the pre-paint booting class and initializes the animated waterfront footer.
 * Theme toggle and mobile nav drawer are handled directly in React inside SiteHeader.
 */
export function PricingPageRuntime() {
  useLayoutEffect(() => {
    document.documentElement.classList.remove('booting');

    const scope = createRuntimeScope();
    import('@/lib/controllers/horizon').then(({ initHorizon }) => {
      if (!scope.signal.aborted) initHorizon(scope);
    });
    return scope.dispose;
  }, []);

  return null;
}
