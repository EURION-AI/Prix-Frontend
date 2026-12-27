'use client';

import { useEffect, useRef, useState } from 'react';

interface TestimonialItem {
  id: string;
  idx: string;
  tag: string;
  location: string;
  team: string;
  quoteBefore: string;
  quoteCode?: string;
  quoteMid?: string;
  quoteCode2?: string;
  quoteAfter: string;
  author: string;
  role: string;
  contextRef: string;
  image: string;
  alt: string;
}

const ITEMS: TestimonialItem[] = [
  {
    id: 'impact',
    idx: '01',
    tag: 'Impact Map',
    location: 'Bengaluru',
    team: 'Payments',
    quoteBefore: 'Seeing ',
    quoteCode: 'cart.js',
    quoteMid: ' trace straight into ',
    quoteCode2: 'receipt.js',
    quoteAfter:
      ' made a one-line fallback bug obvious before we even ran the checkout suite.',
    author: 'Rohan M.',
    role: 'Backend Engineer · Sample note',
    contextRef: 'PR #284 · cart.js',
    image: '/assets/images/testimonial-1.jpg',
    alt: 'Editorial studio portrait of a backend engineer wearing thin glasses and a charcoal crewneck',
  },
  {
    id: 'rules',
    idx: '02',
    tag: 'Rule Engine',
    location: 'Berlin',
    team: 'Platform',
    quoteBefore: 'Keeping ',
    quoteCode: 'clean-architecture.md',
    quoteAfter:
      ' beside the workflow meant reviewers stopped repeating the same boundary comment on every pull request.',
    author: 'Anika S.',
    role: 'Staff Platform Engineer · Sample note',
    contextRef: 'clean-architecture.md',
    image: '/assets/images/testimonial-2.jpg',
    alt: 'Editorial studio portrait of a platform architect wearing a black turtleneck',
  },
  {
    id: 'checks',
    idx: '03',
    tag: 'Syntax Check',
    location: 'Remote',
    team: 'Open Source',
    quoteBefore: 'Running ',
    quoteCode: 'node --check',
    quoteAfter:
      ' on suggested patches caught a stray bracket before I hit commit — quietly useful, never noisy.',
    author: 'David K.',
    role: 'OSS Maintainer · Sample note',
    contextRef: 'PRIX · suggestion check',
    image: '/assets/images/testimonial-3.jpg',
    alt: 'Editorial studio portrait of an open-source maintainer in a slate-olive overshirt',
  },
];

/**
 * Editorial 3-panel spotlight testimonial strip placed right below #explorer ("Follow the charge.").
 * Combines monochrome collapsed rails with a crisp lime-pill active editorial quote card.
 */
export function TestimonialsSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [drawn, setDrawn] = useState(false);
  const [inView, setInView] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [paused, setPaused] = useState(false);
  const [touching, setTouching] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const total = ITEMS.length;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setDrawn(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setDrawn(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const phone = window.matchMedia('(max-width: 760px)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreferences = () => {
      setMobile(phone.matches);
      setPaused(reducedMotion.matches);
    };
    updatePreferences();
    phone.addEventListener('change', updatePreferences);
    reducedMotion.addEventListener('change', updatePreferences);

    let visible = false;
    const updateVisibility = () => setInView(visible && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.5;
      updateVisibility();
    }, { threshold: 0.5 });
    observer.observe(strip);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
      phone.removeEventListener('change', updatePreferences);
      reducedMotion.removeEventListener('change', updatePreferences);
    };
  }, []);

  const rotating = mobile && inView && !paused && !touching;
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => setActiveIdx((activeIdx + 1) % total), 6000);
    return () => window.clearTimeout(timer);
  }, [activeIdx, rotating, total]);

  const prev = () => setActiveIdx((i) => (i - 1 + total) % total);
  const next = () => setActiveIdx((i) => (i + 1) % total);

  return (
    <section
      ref={sectionRef}
      id="testimonials"
      className={`testimonials${drawn ? ' is-drawn' : ''}`}
      aria-labelledby="tm-heading"
    >
      {/* Precision animated CAD/circuit section separator bridging #explorer -> #testimonials */}
      <div className="wrap tm-sep-wrap" aria-hidden="true">
        {/* Desktop wide schematic separator */}
        <svg className="tm-sep-svg tm-sep-desktop" viewBox="0 0 1200 68" preserveAspectRatio="xMidYMid meet" fill="none">
          <g className="tm-sep-base">
            <path d="M0 34 H210 L238 18 H440 L468 34 H564" />
            <path d="M1200 34 H990 L962 18 H760 L732 34 H636" />
            <path className="tm-sep-sub" d="M110 34 L138 50 H488 L516 34" />
            <path className="tm-sep-sub" d="M1090 34 L1062 50 H712 L684 34" />
          </g>

          <path className="tm-sep-pulse is-left" pathLength="1" d="M0 34 H210 L238 18 H440 L468 34 H564" />
          <path className="tm-sep-pulse is-right" pathLength="1" d="M1200 34 H990 L962 18 H760 L732 34 H636" />
          <path className="tm-sep-pulse is-sub-l" pathLength="1" d="M110 34 L138 50 H488 L516 34" />
          <path className="tm-sep-pulse is-sub-r" pathLength="1" d="M1090 34 L1062 50 H712 L684 34" />

          <g className="tm-sep-ticks">
            <path d="M339 13 V23 M334 18 H344" />
            <path d="M861 13 V23 M856 18 H866" />
            <path d="M312 45 V55 M307 50 H317" />
            <path d="M888 45 V55 M883 50 H893" />
          </g>

          <g className="tm-sep-vias">
            <circle cx="110" cy="34" r="3.4" />
            <circle cx="238" cy="18" r="3.2" />
            <circle cx="440" cy="18" r="3.2" />
            <circle cx="516" cy="34" r="3" />
            <circle cx="684" cy="34" r="3" />
            <circle cx="760" cy="18" r="3.2" />
            <circle cx="962" cy="18" r="3.2" />
            <circle cx="1090" cy="34" r="3.4" />
          </g>

          <g className="tm-sep-core" transform="translate(600 34)">
            <circle className="tm-sep-halo" r="14" />
            <circle className="tm-sep-ring" r="19" />
            <rect className="tm-sep-diamond" x="-9.5" y="-9.5" width="19" height="19" rx="3" transform="rotate(45)" />
            <circle className="tm-sep-dot" r="4.2" />
          </g>
        </svg>

        {/* Dedicated crisp mobile schematic separator (zero sub-pixel downscaling) */}
        <svg className="tm-sep-svg tm-sep-mobile" viewBox="0 0 360 56" preserveAspectRatio="xMidYMid meet" fill="none">
          <g className="tm-sep-base">
            <path d="M4 28 H56 L72 13 H128 L144 28 H158" />
            <path d="M356 28 H304 L288 13 H232 L216 28 H202" />
            <path className="tm-sep-sub" d="M34 28 L50 43 H130 L146 28" />
            <path className="tm-sep-sub" d="M326 28 L310 43 H230 L214 28" />
          </g>

          <path className="tm-sep-pulse is-left" pathLength="1" d="M4 28 H56 L72 13 H128 L144 28 H158" />
          <path className="tm-sep-pulse is-right" pathLength="1" d="M356 28 H304 L288 13 H232 L216 28 H202" />
          <path className="tm-sep-pulse is-sub-l" pathLength="1" d="M34 28 L50 43 H130 L146 28" />
          <path className="tm-sep-pulse is-sub-r" pathLength="1" d="M326 28 L310 43 H230 L214 28" />

          <g className="tm-sep-vias">
            <circle cx="34" cy="28" r="3" />
            <circle cx="72" cy="13" r="2.8" />
            <circle cx="128" cy="13" r="2.8" />
            <circle cx="232" cy="13" r="2.8" />
            <circle cx="288" cy="13" r="2.8" />
            <circle cx="326" cy="28" r="3" />
          </g>

          <g className="tm-sep-core" transform="translate(180 28)">
            <circle className="tm-sep-halo" r="13" />
            <circle className="tm-sep-ring" r="17" />
            <rect className="tm-sep-diamond" x="-8.5" y="-8.5" width="17" height="17" rx="3" transform="rotate(45)" />
            <circle className="tm-sep-dot" r="3.8" />
          </g>
        </svg>
      </div>

      <div className="wrap">
        <div className="tm-top">
          <div className="tm-heading-group">
            <span className="tm-eyebrow">
              <span className="tm-slash" aria-hidden="true">//</span>
              Field notes · Preview
            </span>
            <h2 id="tm-heading" className="tm-heading">
              What engineers{' '}
              <span className="tm-circle-word">
                <em>notice</em>
                <svg className="tm-circle-svg" viewBox="0 0 184 74" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    pathLength="1"
                    d="M28 16 C64 4, 146 5, 169 27 C183 41, 167 62, 118 66 C66 70, 17 59, 12 37 C8 20, 36 10, 74 10"
                  />
                </svg>
              </span>{' '}
              <em>first.</em>
            </h2>
            <p className="tm-sub">
              Illustrative review notes showing how PRIX{' '}
              <span className="tm-ul tm-ul-1">
                traces changes
                <svg viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
                  <path pathLength="1" d="M1 6.5 Q38 2 76 6 T119 4.5" />
                </svg>
              </span>
              ,{' '}
              <span className="tm-ul tm-ul-2">
                enforces repo rules
                <svg viewBox="0 0 150 10" preserveAspectRatio="none" aria-hidden="true">
                  <path pathLength="1" d="M1 5.5 Q45 9 94 4 T149 6" />
                </svg>
              </span>
              , and{' '}
              <span className="tm-ul tm-ul-3">
                checks patches
                <svg viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
                  <path pathLength="1" d="M1 6 Q40 2.5 82 6.5 T119 4.5" />
                </svg>
              </span>
              .
            </p>
          </div>

          <div className="tm-controls" role="group" aria-label="Testimonial navigation">
            <span className="tm-counter" aria-live={rotating ? 'off' : 'polite'}>
              {String(activeIdx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
            {mobile && (
              <button
                type="button"
                className="tm-arrow"
                onClick={() => setPaused(!paused)}
                aria-label={paused ? 'Play notes' : 'Pause notes'}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={paused ? 'M8 5l10 7-10 7Z' : 'M8 5v14M16 5v14'} />
                </svg>
              </button>
            )}
            <button type="button" className="tm-arrow" onClick={prev} aria-label="Previous note">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 12H5m6-6-6 6 6 6" />
              </svg>
            </button>
            <button type="button" className="tm-arrow" onClick={next} aria-label="Next note">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>

        <div
          ref={stripRef}
          className="tm-strip"
          role="region"
          aria-label="Developer review notes"
          onTouchStart={(event) => {
            if (!mobile || event.touches.length !== 1) return;
            const { clientX, clientY } = event.touches[0];
            touchStart.current = { x: clientX, y: clientY };
            setTouching(true);
          }}
          onTouchEnd={(event) => {
            const start = touchStart.current;
            touchStart.current = null;
            setTouching(false);
            if (!start || event.touches.length) return;
            const dx = event.changedTouches[0].clientX - start.x;
            const dy = event.changedTouches[0].clientY - start.y;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
              if (dx < 0) next();
              else prev();
            }
          }}
          onTouchCancel={() => {
            touchStart.current = null;
            setTouching(false);
          }}
        >
          {ITEMS.map((item, i) => {
            const active = i === activeIdx;
            return (
              <div
                key={item.id}
                className={`tm-card${active ? ' is-active' : ''}`}
                role={active ? 'article' : 'button'}
                tabIndex={active ? -1 : 0}
                aria-expanded={active}
                aria-label={active ? undefined : `Show note from ${item.author}`}
                onClick={() => {
                  if (!active) setActiveIdx(i);
                }}
                onKeyDown={(e) => {
                  if (!active && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    setActiveIdx(i);
                  }
                }}
              >
                <div className="tm-media">
                  <img
                    className="tm-portrait"
                    src={item.image}
                    alt={item.alt}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="tm-rail-idx" aria-hidden="true">
                    {item.idx}
                  </span>
                </div>

                <div className="tm-body">
                  <div className="tm-tags">
                    <span className="tm-pill-accent">{item.tag}</span>
                    <span className="tm-pill-meta">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
                        <circle cx="12" cy="11" r="2.2" />
                      </svg>
                      {item.location} · {item.team}
                    </span>
                  </div>

                  <blockquote className="tm-quote">
                    &ldquo;{item.quoteBefore}
                    {item.quoteCode && <code>{item.quoteCode}</code>}
                    {item.quoteMid}
                    {item.quoteCode2 && <code>{item.quoteCode2}</code>}
                    {item.quoteAfter}&rdquo;
                  </blockquote>

                  <div className="tm-footer-row">
                    <div className="tm-author">
                      <strong>{item.author}</strong>
                      <span>{item.role}</span>
                    </div>
                    <span className="tm-context-ref">{item.contextRef}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="tm-note-bar">
          <p className="tm-note">
            Sample layout preview — illustrative quotes reflecting real PRIX workflow steps.
          </p>
          <div className="tm-dots" role="tablist" aria-label="Choose note">
            {ITEMS.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={i === activeIdx}
                aria-label={`Note ${item.idx}`}
                className={`tm-dot${i === activeIdx ? ' is-active' : ''}`}
                onClick={() => setActiveIdx(i)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
