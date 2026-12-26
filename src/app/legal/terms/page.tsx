import { AppShell } from '@/components/layout/AppShell';

export default function TermsPage() {
  return (
    <AppShell>
      <div className="wrap app-prose">
        <span className="app-eyebrow">Legal</span>
        <h1 className="app-title" style={{ marginBottom: 16 }}>Terms of <em>Service</em></h1>
        <p>By using PRIX AI Auditor, you agree to review generated suggestions before merging to production and to use the service lawfully.</p>
        <h2>Plans &amp; 30% AI Budget Caps</h2>
        <p>Paid plans include a transparent 30% monthly AI budget cap. At 75% usage, reviews switch to lite mode; at 100% usage, reviews fall back gracefully to free models for the remainder of the cycle.</p>
        <h2>Cancellation</h2>
        <p>You may cancel recurring Razorpay or PayPal subscriptions anytime from Billing settings. Access continues through the end of your current billing cycle.</p>
        <h2>Contact</h2>
        <p>Support: <code>support@prixai.xyz</code>.</p>
      </div>
    </AppShell>
  );
}
