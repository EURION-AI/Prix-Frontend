'use client';

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import { AppShell } from '@/components/layout/AppShell';

import styles from './feedback.module.css';

const sentiments = ['Frustrated', 'Disappointed', 'Neutral', 'Happy', 'Delighted'];
const smiles = [
  'M7 16Q12 10 17 16',
  'M7 15Q12 12 17 15',
  'M7 15H17',
  'M7 14Q12 20 17 14',
  'M6.5 13.5H17.5C16.2 20.5 7.8 20.5 6.5 13.5Z',
];

export default function FeedbackPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, rating, message }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data.delivered) {
        setError(data?.error || 'Could not send feedback.');
      } else {
        setDone('Thanks for the feedback! Our team reads every note.');
        setMessage('');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className={styles.panel}>
        <div className={styles.art}>
          <Image
            src="/assets/images/og-banner.jpg?v=3"
            alt="PRIX — Trace the change. A sunset over the waterfront skyline."
            fill
            priority
          />
        </div>

        <div className={styles.content}>
          <h1>Share your <em>feedback.</em></h1>
          <p className={styles.intro}>
            Tell the PRIX team about a helpful review, a bug we missed, or a feature you’d like to see.
          </p>

          <form className={styles.form} onSubmit={onSubmit}>
            <fieldset className={styles.rating}>
              <legend>How was your experience?</legend>
              <div className={styles.faces}>
                {sentiments.map((label, i) => (
                  <label key={label} title={label}>
                    <input
                      type="radio"
                      name="rating"
                      value={i + 1}
                      aria-label={label}
                      checked={rating === i + 1}
                      onChange={() => setRating(i + 1)}
                    />
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <path d={smiles[i]} />
                      {i === 4 ? (
                        <path d="M6.7 10Q8.4 6.6 10 10M14 10Q15.6 6.6 17.3 10" />
                      ) : (
                        <path d="M8.5 9v1m7-1v1" />
                      )}
                    </svg>
                  </label>
                ))}
                <span>{sentiments[rating - 1]}</span>
              </div>
            </fieldset>

            <div className={styles.details}>
              <label htmlFor="fb-name">
                Name
                <input id="fb-name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
              </label>
              <label htmlFor="fb-email">
                Email <span>(optional)</span>
                <input id="fb-email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
              </label>
            </div>

            <label htmlFor="fb-msg">
              Message
              <textarea
                id="fb-msg"
                required
                minLength={5}
                rows={3}
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="What happened? What did you expect?"
              />
            </label>
            {done && <p role="status" className={styles.success}>{done}</p>}
            {error && <p role="alert" className={styles.error}>{error}</p>}
            <button type="submit" className={styles.send} disabled={busy}>
              {busy ? 'Sending…' : 'Send feedback'}
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 3 3 10.5l7 3.5 3.5 7L21 3Zm0 0L10 14" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
