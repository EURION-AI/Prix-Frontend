'use client';

import { SITE } from '@/lib/site';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';

const NAV_ITEMS = [
  { href: '/#workflow', label: 'How it works', match: '' },
  { href: '/#features', label: 'Features', match: '' },
  { href: '/pricing', label: 'Pricing', match: '/pricing' },
  { href: '/affiliate', label: 'Affiliate', match: '/affiliate' },
  { href: '/feedback', label: 'Feedback', match: '/feedback' },
  { href: '/dashboard', label: 'Dashboard', match: '/dashboard' },
];

/**
 * Floating Sticky Animated Fluid Pill Navbar (exact prix-next design).
 * Refactored into a clean React client component so `#runner` sliding pill,
 * theme toggle (`data-theme`), and mobile drawer animate smoothly on EVERY route.
 */
export function SiteHeader({ subpage = false }: { subpage?: boolean } = {}) {
  const pathname = usePathname() || '/';
  const navRef = useRef<HTMLElement | null>(null);
  const runnerRef = useRef<HTMLSpanElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const { user, loading } = useAuth();

  const moveRunner = useCallback((el: HTMLElement | null, instant = false) => {
    const runner = runnerRef.current;
    const nav = navRef.current;
    if (!runner || !nav || !el) {
      if (runner) runner.style.opacity = '0';
      return;
    }
    if (instant) {
      runner.style.transition = 'none';
    }
    runner.style.width = `${el.offsetWidth}px`;
    runner.style.height = `${el.offsetHeight}px`;
    runner.style.transform = `translate3d(${el.offsetLeft}px, ${el.offsetTop}px, 0)`;
    runner.style.opacity = '1';
    if (instant) {
      void runner.offsetWidth;
      runner.style.transition = '';
    }
  }, []);

  const resetRunnerToActive = useCallback((instant = false) => {
    const nav = navRef.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLElement>('a[aria-current="page"]');
    moveRunner(active, instant);
  }, [moveRunner]);

  useEffect(() => {
    const currentTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    setTheme(currentTheme);

    const onScroll = () => setCompact(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    const id = window.requestAnimationFrame(() => resetRunnerToActive(false));
    // Re-measure after the sticky compact pill CSS transition finishes so #runner never drifts left
    const t1 = window.setTimeout(() => resetRunnerToActive(true), 220);
    const t2 = window.setTimeout(() => resetRunnerToActive(true), 460);
    let resizeRaf = 0;
    let resizeSettle = 0;
    const onResize = () => {
      resetRunnerToActive(true);
      window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => resetRunnerToActive(true));
      window.clearTimeout(resizeSettle);
      resizeSettle = window.setTimeout(() => resetRunnerToActive(true), 120);
    };
    window.addEventListener('resize', onResize);
    const nav = navRef.current;
    const bar = nav?.parentElement ?? null;
    const onTransitionEnd = () => resetRunnerToActive(true);
    bar?.addEventListener('transitionend', onTransitionEnd);
    const ro =
      typeof ResizeObserver !== 'undefined' && nav
        ? new ResizeObserver(onResize)
        : null;
    if (ro && nav) {
      ro.observe(nav);
      if (bar) ro.observe(bar);
    }
    document.fonts?.ready.then(() => resetRunnerToActive(true)).catch(() => {});
    return () => {
      window.cancelAnimationFrame(id);
      window.cancelAnimationFrame(resizeRaf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(resizeSettle);
      window.removeEventListener('resize', onResize);
      bar?.removeEventListener('transitionend', onTransitionEnd);
      ro?.disconnect();
    };
  }, [pathname, user, loading, compact, resetRunnerToActive]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('prix-theme', next);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className={`mast${compact ? ' compact' : ''}`}>
        <div className="wrap bar">
          <Link href={subpage || pathname !== '/' ? '/' : '#top'} className="wordmark" aria-label="PRIX home">
            <svg className="wm-mark" viewBox="0 0 42 36" aria-hidden="true">
              <use href="#prix-path" />
            </svg>
            <svg className="wordmark-matrix" viewBox="0 0 224 70" aria-hidden="true">
              <use className="wm-dim" href="#prix-matrix-dim" />
              <use className="wm-lit" href="#prix-matrix-lit" />
            </svg>
          </Link>

          <nav
            ref={navRef}
            aria-label="Main"
            id="nav"
            className={menuOpen ? 'open' : undefined}
            onMouseLeave={() => resetRunnerToActive(false)}
          >
            <span ref={runnerRef} id="runner" aria-hidden="true" />
            {NAV_ITEMS.map((item) => {
              const isActive = item.match ? pathname.startsWith(item.match) : false;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  onMouseEnter={(e) => moveRunner(e.currentTarget)}
                  onFocus={(e) => moveRunner(e.currentTarget)}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
              );
            })}
            <a
              className="phone-docs"
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </nav>

          <div className="actions">
            <button
              id="theme"
              type="button"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
            >
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                <use className="night" href="#moon" />
                <use className="day" href="#sun" />
              </svg>
            </button>

            {user ? (
              <Link className="nav-auth-chip" href="/dashboard">
                {user.avatarUrl && (
                  <img className="nav-auth-avatar" src={user.avatarUrl} alt="" />
                )}
                <span>@{user.username}</span>
              </Link>
            ) : loading ? (
              <span className="nav-auth-chip nav-auth-skeleton" aria-hidden="true" />
            ) : (
              <Link
                className="button dark small"
                href={
                  pathname &&
                  pathname !== '/' &&
                  pathname !== '/login' &&
                  !pathname.startsWith('/login/') &&
                  !pathname.startsWith('/ref/')
                    ? `/login?next=${encodeURIComponent(pathname)}`
                    : '/login'
                }
              >
                Sign in
              </Link>
            )}

            <button
              className="toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
