'use client';

import { useEffect, useRef, useState } from 'react';

type Status = 'idle' | 'error' | 'sending' | 'sent';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Interactive newsletter subscribe capsule with collapse -> envelope seal ->
 * paper-plane takeoff SVG animation -> confirmed checkmark pill (frontend-only).
 */
export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'sending' || status === 'sent') return;

    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setStatus('error');
      setErrorMsg('Enter a valid email address.');
      return;
    }

    setErrorMsg('');
    setSubmittedEmail(trimmed);
    setStatus('sending');

    // Sequence matches CSS envelope-seal + paper-plane flight animation
    timerRef.current = window.setTimeout(() => {
      setStatus('sent');
    }, 960);
  }

  function handleReset() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setEmail('');
    setSubmittedEmail('');
    setErrorMsg('');
    setStatus('idle');
  }

  const boxClass =
    status === 'error'
      ? 'nl-box is-error'
      : status === 'sending'
        ? 'nl-box is-sending'
        : status === 'sent'
          ? 'nl-box is-sent'
          : 'nl-box';

  return (
    <div className={boxClass}>
      <span className="nl-label">
        <span className="nl-dot" aria-hidden="true" />
        Newsletter &amp; release updates
      </span>

      <form className="nl-form" onSubmit={handleSubmit} noValidate aria-label="Subscribe to newsletter">
        {status === 'sent' ? (
          <div className="nl-confirmed" role="status" aria-live="polite">
            <svg className="nl-check-svg" viewBox="0 0 36 36" aria-hidden="true">
              <circle className="nl-check-ring" cx="18" cy="18" r="16" />
              <path className="nl-check-tick" d="M11 18.5 15.8 23.2 25.2 13.6" />
            </svg>
            <div className="nl-confirm-copy">
              <strong>You&apos;re subscribed</strong>
              <span>{submittedEmail}</span>
            </div>
            <button type="button" className="nl-reset" onClick={handleReset}>
              Add another
            </button>
          </div>
        ) : (
          <>
            <div className="nl-input-wrap">
              <svg className="nl-mail-ico" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2.5" y="4.5" width="19" height="15" rx="2.8" />
                <path d="m3.5 6.5 8.5 6.2 8.5-6.2" />
              </svg>
              <input
                className="nl-input"
                type="email"
                name="email"
                value={email}
                autoComplete="email"
                placeholder="you@company.com"
                aria-label="Email address for newsletter"
                aria-invalid={status === 'error'}
                onChange={(ev) => {
                  setEmail(ev.target.value);
                  if (status === 'error') {
                    setStatus('idle');
                    setErrorMsg('');
                  }
                }}
              />
            </div>

            <button className="nl-btn" type="submit" aria-label={status === 'sending' ? 'Subscribing' : 'Subscribe'}>
              {status === 'sending' ? (
                <svg className="nl-spinner" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" strokeDasharray="34 22" />
                </svg>
              ) : (
                <>
                  <span className="nl-btn-text">Subscribe</span>
                  <svg className="nl-btn-arrow" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </>
              )}
            </button>
          </>
        )}

        {/* Envelope seal -> paper-plane takeoff SVG overlay triggered on submit */}
        {status === 'sending' && (
          <svg className="nl-flight-svg" viewBox="0 0 220 110" aria-hidden="true">
            <path className="nl-arc-trail" d="M30 74 C76 58, 128 32, 206 10" />
            <g className="nl-env-group">
              <rect x="8" y="68" width="32" height="21" rx="3.5" fill="#d9f747" stroke="#232432" strokeWidth="1.8" />
              <path className="nl-env-flap" d="M9 69 L24 80 L39 69" fill="#eefc9a" stroke="#232432" strokeWidth="1.8" strokeLinejoin="round" />
            </g>
            <g className="nl-plane-burst">
              <path d="M-16 -8 L18 0 L-16 8 L-9 0 Z" fill="#d9f747" stroke="#232432" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M-9 0 L18 0" stroke="#232432" strokeWidth="1.2" />
            </g>
          </svg>
        )}
      </form>

      <p className="nl-hint" aria-live="polite">
        {status === 'error'
          ? errorMsg
          : status === 'sent'
            ? 'Frontend demo preview — no email was sent.'
            : 'Release notes only. Unsubscribe anytime.'}
      </p>
    </div>
  );
}
