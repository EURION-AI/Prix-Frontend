'use client';

import { useLayoutEffect } from 'react';
import { createRuntimeScope } from '@/lib/controllers/runtimeScope';

interface AnimationContext {
  add(callback: () => void): void;
  kill(): void;
}

declare const gsap: { context(callback: () => void): AnimationContext };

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
    script.addEventListener('error', () => {
      script.remove();
      reject(new Error(`Failed to load ${src}`));
    }, { once: true });
    document.body.appendChild(script);
  });
}

/**
 * Code-split runtime orchestrator.
 * 1. Loads GSAP, ScrollTrigger, and Lenis deterministically (self-hosted from /assets/vendor/).
 * 2. Dynamically imports each feature controller as its own JS chunk in exact dependency order.
 */
export function PrixRuntime() {
  useLayoutEffect(() => {
    const scope = createRuntimeScope();

    async function boot() {
      await loadScriptOnce('/assets/vendor/gsap.min.js');
      await loadScriptOnce('/assets/vendor/ScrollTrigger.min.js');
      await loadScriptOnce('/assets/vendor/lenis.min.js');
      if (scope.signal.aborted) return;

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

      if (scope.signal.aborted) return;

      // Collect only this visit's GSAP timelines and ScrollTriggers.
      const context = gsap.context(() => {});
      // Kill without replaying tween callbacks during navigation.
      scope.onDispose(() => context.kill());
      context.add(() => {
        initMain(scope);
        initExperience(scope);
        initStudio(scope);
        initMotion(scope);
        initPassages(scope);
        initNetwork(scope);
        initWorkbench(scope);
        initHorizon(scope);
      });

      // Release static pre-paint cover once motion and interactive controllers are initialized
      document.documentElement.classList.remove('booting');
    }

    boot().catch((error) => {
      if (scope.signal.aborted) return;
      scope.dispose();
      document.documentElement.classList.remove('booting');
      console.error('[PRIX] Homepage initialization failed', error);
    });

    return scope.dispose;
  }, []);

  return null;
}
