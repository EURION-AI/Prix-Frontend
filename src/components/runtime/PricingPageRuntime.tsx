'use client';

import { useEffect } from 'react';

/**
 * Lightweight runtime strictly for standalone subpages (e.g. /pricing).
 * Wires theme toggle, mobile nav drawer, and the animated waterfront footer
 * without booting home-only GSAP/ScrollTrigger/IDE controllers.
 */
export function PricingPageRuntime() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('booting');

    const themeBtn = document.querySelector<HTMLButtonElement>('#theme');
    const setTheme = (value: string) => {
      root.dataset.theme = value;
      if (themeBtn) {
        const label = value === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
        themeBtn.setAttribute('aria-label', label);
        themeBtn.title = label;
      }
    };
    setTheme(root.dataset.theme || 'light');

    const onThemeClick = () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      setTheme(next);
      try {
        localStorage.setItem('prix-theme', next);
      } catch {}
    };
    themeBtn?.addEventListener('click', onThemeClick);

    const toggle = document.querySelector<HTMLButtonElement>('.toggle');
    const nav = document.querySelector<HTMLElement>('#nav');
    const onToggle = () => {
      if (!toggle || !nav) return;
      const open = !nav.classList.contains('open');
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle?.addEventListener('click', onToggle);

    import('@/lib/controllers/horizon').then(({ initHorizon }) => {
      initHorizon();
    });

    return () => {
      themeBtn?.removeEventListener('click', onThemeClick);
      toggle?.removeEventListener('click', onToggle);
    };
  }, []);

  return null;
}
