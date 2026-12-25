import { AppShell } from '@/components/layout/AppShell';

export default function SecurityPage() {
  return (
    <AppShell>
      <div className="wrap app-prose">
        <span className="app-eyebrow">Legal</span>
        <h1 className="app-title" style={{ marginBottom: 16 }}>Security <em>Overview</em></h1>
        <p>PRIX separates its public web interface from privileged infrastructure via a hardened Backend-for-Frontend (BFF) proxy.</p>
        <ul>
          <li><strong>Zero secrets on the frontend:</strong> Database credentials, OAuth secrets, and payment keys exist solely on the backend service.</li>
          <li><strong>Signed sessions:</strong> HMAC-SHA256 verified cookies with constant-time comparisons (<code>timingSafeEqual</code>).</li>
          <li><strong>Verified payments:</strong> Every checkout and webhook verifies cryptographic signatures, plan identifiers, and account ownership transactionally.</li>
          <li><strong>Responsible disclosure:</strong> Report vulnerabilities to <code>support@prixai.xyz</code>.</li>
        </ul>
      </div>
    </AppShell>
  );
}
