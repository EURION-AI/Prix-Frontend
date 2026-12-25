import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';

export default function CheckoutCancelPage() {
  return (
    <AppShell>
      <div className="wrap app-center">
        <div className="app-auth-card">
          <span className="app-eyebrow" style={{ justifyContent: 'center' }}>
            Checkout Cancelled
          </span>
          <h1 className="app-title" style={{ fontSize: '1.9rem' }}>No charge <em>made</em></h1>
          <p className="app-subtitle" style={{ margin: '10px auto 24px' }}>
            Your checkout session was cancelled. You can retry anytime or reach us at support@prixai.xyz.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link className="button dark small" href="/pricing">View plans</Link>
            <Link className="button outline small" href="/dashboard">Dashboard</Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
