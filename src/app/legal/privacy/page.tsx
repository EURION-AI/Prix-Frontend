import { AppShell } from '@/components/layout/AppShell';

export default function PrivacyPage() {
  return (
    <AppShell>
      <div className="wrap app-prose">
        <span className="app-eyebrow">Legal</span>
        <h1 className="app-title" style={{ marginBottom: 16 }}>Privacy <em>Policy</em></h1>
        <p>PRIX AI Auditor collects only the data required to authenticate your GitHub account, manage selected repositories, and process subscriptions.</p>
        <h2>Data we process</h2>
        <ul>
          <li>GitHub account ID, username, avatar URL, and verified email address.</li>
          <li>Selected repository identifiers and GitHub App installation IDs.</li>
          <li>Subscription tier, billing dates, and payment provider references (Razorpay / PayPal). We never store raw card details.</li>
        </ul>
        <h2>Security &amp; sessions</h2>
        <p>All session tokens are HMAC-SHA256 signed, <code>HttpOnly</code>, and <code>SameSite=Lax</code> cookies. Database credentials, OAuth secrets, and payment keys remain exclusively on our backend server.</p>
        <h2>Contact</h2>
        <p>Questions or deletion requests: <code>support@prixai.xyz</code>.</p>
      </div>
    </AppShell>
  );
}
