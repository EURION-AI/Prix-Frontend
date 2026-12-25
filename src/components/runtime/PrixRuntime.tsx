'use client';

import { useEffect } from 'react';

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-prix-vendor="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.dataset.prixVendor = src;
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true';
      resolve();
    }, { once: true });
    script.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
    document.body.appendChild(script);
  });
}

/**
 * Code-split runtime orchestrator.
 * 1. Loads GSAP, ScrollTrigger, and Lenis deterministically (self-hosted from /assets/vendor/).
 * 2. Dynamically imports each feature controller as its own JS chunk in exact dependency order.
 */
export function PrixRuntime() {
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        await loadScriptOnce('/assets/vendor/gsap.min.js');
        await loadScriptOnce('/assets/vendor/ScrollTrigger.min.js');
        await loadScriptOnce('/assets/vendor/lenis.min.js');
      } catch (err) {
        console.error('[PRIX] Vendor script load error:', err);
        document.documentElement.classList.remove('booting');
        return;
      }

      if (cancelled) return;

      // Code-split dynamic imports matching the exact execution order of the original static page
      const [
        { initMain },
        { initExperience },
        { initStudio },
        { initMotion },
        { initPassages },
        { initNetwork },
        { initWorkbench },
        { initHorizon },
      ] = await Promise.all([
        import('@/lib/controllers/main'),
        import('@/lib/controllers/experience'),
        import('@/lib/controllers/studio'),
        import('@/lib/controllers/motion'),
        import('@/lib/controllers/passages'),
        import('@/lib/controllers/network'),
        import('@/lib/controllers/workbench'),
        import('@/lib/controllers/horizon'),
      ]);

      if (cancelled) return;

      initMain();
      initExperience();
      initStudio();
      initMotion();
      initPassages();
      initNetwork();
      initWorkbench();
      initHorizon();

      // Release static pre-paint cover once motion and interactive controllers are initialized
      document.documentElement.classList.remove('booting');
    }

    boot();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
