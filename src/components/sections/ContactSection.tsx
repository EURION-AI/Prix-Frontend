'use client';

import { NewsletterForm } from './NewsletterForm';

/**
 * Contact & feedback section (#contact) with animated flying paper airplane SVG scene
 * and interactive newsletter subscribe capsule (frontend-only demo).
 */
export function ContactSection() {
  return (
    <section id="contact" aria-labelledby="contact-heading">
      <div className="passage contact-cut" aria-hidden="true" />
      <div className="wrap invitation">
        <div>
          <div className="eyebrow">
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
              <use href="#chat" />
            </svg>
            Contact the maintainer
          </div>
          <h2 id="contact-heading">
            What did <em>we miss?</em>
          </h2>
          <p>Show us the line PRIX got wrong and what you expected it to catch.</p>
          <div className="invite-actions">
            <a
              className="button primary"
              href="https://github.com/Rachit-Tiwari-7/PRIX/issues/new"
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg className="icon brand" aria-hidden="true">
                <use href="#github" />
              </svg>
              Open an issue
            </a>
            <a href="#setup">Set up PRIX</a>
          </div>
        </div>
        <div className="contact-book">
          <div className="mail-flight-wrap" aria-hidden="true">
            <svg className="mail-flight" viewBox="0 0 560 220" fill="none">
              <defs>
                <mask id="flight-mask">
                  <path
                    id="flight-reveal"
                    d="M36 184 C118 192 174 140 218 96 C250 64 294 64 288 94 C282 124 236 120 244 88 C258 38 358 34 536 22"
                    fill="none"
                    stroke="white"
                    strokeWidth="14"
                    strokeLinecap="round"
                    pathLength="1"
                    strokeDasharray="0 1"
                  />
                </mask>
              </defs>
              <g className="sky-clouds">
                <path
                  className="sky-cloud c1"
                  d="M366 78 H426 Q434 78 434 70 Q434 62 424 62 Q420 50 406 50 Q392 50 388 61 Q376 60 374 70 Q366 70 366 78 Z"
                />
                <path
                  className="sky-cloud c2"
                  d="M98 64 H148 Q155 64 155 57 Q155 51 146 51 Q142 41 130 41 Q118 41 114 50 Q105 50 103 57 Q98 57 98 64 Z"
                />
              </g>
              <path
                id="flight-trail"
                d="M36 184 C118 192 174 140 218 96 C250 64 294 64 288 94 C282 124 236 120 244 88 C258 38 358 34 536 22"
                fill="none"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeDasharray="7 9"
                mask="url(#flight-mask)"
              />
              <g className="mail-origin" transform="translate(36 184)">
                <circle className="origin-ring" r="10" />
                <rect x="-11" y="-7.5" width="22" height="15" rx="2.5" className="origin-env" />
                <path d="M-10 -6.5 L0 1.5 L10 -6.5" className="origin-flap" />
              </g>
              <g className="paper-plane" opacity="0">
                <path className="plane-shadow" d="M-30 -15 L34 0 L-30 15 L-18 0 Z" transform="translate(-3 9)" />
                <path className="plane-top" d="M-30 -15 L34 0 L-18 0 Z" />
                <path className="plane-fold" d="M-18 0 L34 0 L-30 15 Z" />
                <path className="plane-crease" d="M-18 0 L-22 12 L-8 4.5 Z" />
              </g>
              <path className="flight-breeze b1" d="M412 138 Q442 132 470 138 T526 134" />
              <path className="flight-breeze b2" d="M446 154 Q470 149 496 154" />
            </svg>
          </div>
          <a href="https://github.com/Rachit-Tiwari-7" target="_blank" rel="noopener noreferrer">
            <svg className="icon brand" aria-hidden="true">
              <use href="#github" />
            </svg>
            @Rachit-Tiwari-7
          </a>
          <div>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
              <use href="#mail" />
            </svg>
            hello@prix.example <small>Placeholder</small>
          </div>
          <NewsletterForm />
        </div>
      </div>
    </section>
  );
}
