'use client';

import { useState, type FormEvent } from 'react';
import { AppShell } from '@/components/layout/AppShell';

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
      <div className="wrap" style={{ maxWidth: 680 }}>
        <div className="app-head">
          <div>
            <span className="app-eyebrow">Community</span>
            <h1 className="app-title">Share <em>Feedback</em></h1>
            <p className="app-subtitle">Spot a false positive, bug, or feature idea? Send it straight to the PRIX team.</p>
          </div>
        </div>

        <form className="app-card" onSubmit={onSubmit}>
          {done && <div className="app-banner app-banner-ok"><span>{done}</span></div>}
          {error && <div className="app-banner app-banner-warn"><span>{error}</span></div>}

          <div className="app-grid app-grid-2">
            <div className="app-field">
              <label className="app-label" htmlFor="fb-name">Name</label>
              <input id="fb-name" className="app-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </div>
            <div className="app-field">
              <label className="app-label" htmlFor="fb-email">Email (optional)</label>
              <input id="fb-email" type="email" className="app-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
            </div>
          </div>

          <div className="app-field">
            <span className="app-label">Rating</span>
            <div className="app-rating-row">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`app-rating-btn${rating === n ? ' active' : ''}`}
                  onClick={() => setRating(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="app-field">
            <label className="app-label" htmlFor="fb-msg">Message</label>
            <textarea
              id="fb-msg"
              className="app-textarea"
              required
              minLength={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us what's working well or what should be improved…"
            />
          </div>

          <button type="submit" className="button dark" disabled={busy}>
            {busy ? 'Sending…' : 'Send feedback'}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
