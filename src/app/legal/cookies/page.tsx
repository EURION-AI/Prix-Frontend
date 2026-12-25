import { AppShell } from '@/components/layout/AppShell';

export default function CookiesPage() {
  return (
    <AppShell>
      <div className="wrap app-prose">
        <span className="app-eyebrow">Legal</span>
        <h1 className="app-title" style={{ marginBottom: 16 }}>Cookie <em>Policy</em></h1>
        <p>PRIX uses minimal, essential cookies only:</p>
        <ul>
          <li><code>prix_session</code> — HMAC-signed <code>HttpOnly</code> session cookie for authenticated access.</li>
          <li><code>prix_gh_token</code> — AES-256-GCM encrypted <code>HttpOnly</code> GitHub OAuth token cookie.</li>
          <li><code>prix_oauth_state</code> — Short-lived CSRF state cookie used during GitHub sign-in.</li>
          <li><code>prix_aff</code> — Optional 30-day referral attribution cookie when arriving via a referral link.</li>
        </ul>
        <p>Theme preference (<code>prix-theme</code>) is stored locally in your browser&apos;s <code>localStorage</code>.</p>
      </div>
    </AppShell>
  );
}
