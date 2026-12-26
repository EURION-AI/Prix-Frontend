import { AppShell } from '@/components/layout/AppShell';

const RELEASES = [
  {
    version: 'v2.4 · Preview',
    date: 'December 2026',
    title: 'New Design System + Hardened Backend BFF',
    items: [
      'Migrated all SaaS workflows into the obsidian & satin-volt design system with animated fluid pill navigation on every route.',
      'Moved all payment, OAuth, and database secrets strictly off Vercel to the HF Space backend.',
      'Replaced unsigned cookies with HMAC-SHA256 signed HttpOnly sessions and constant-time webhook verification.',
    ],
  },
  {
    version: 'v2.3',
    date: 'December 2026',
    title: '30% Monthly AI Budget Caps & Graceful Degradation',
    items: [
      'Introduced 5 transparent tiers: Free ($0), Starter ($2.99), Pro ($5.99), Pro+ ($8.99), and Team ($19.00).',
      'Added automatic 3-stage protection: full agentic (0–75%), lite mode (75–100%), and :free model fallback (100%).',
    ],
  },
  {
    version: 'v2.2',
    date: 'December 2026',
    title: 'Multi-Agent Specialists & Global Judge',
    items: [
      'Added parallel bug-logic, security, and performance/breaking-change specialist agents.',
      'Added bounded Tier 2 tool-calling investigator and PR-wide Global Judge deduplication.',
    ],
  },
];

export default function ChangelogPage() {
  return (
    <AppShell>
      <div className="wrap" style={{ maxWidth: 820 }}>
        <div className="app-head">
          <div>
            <span className="app-eyebrow">Changelog</span>
            <h1 className="app-title">What&apos;s <em>New</em></h1>
            <p className="app-subtitle">Latest upgrades across PRIX AI Auditor and the web platform.</p>
          </div>
        </div>

        <div className="app-repo-list" style={{ gap: 20 }}>
          {RELEASES.map((rel) => (
            <article key={rel.version} className="app-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                <span className="app-badge app-badge-volt">{rel.version}</span>
                <span style={{ fontSize: 13, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>{rel.date}</span>
              </div>
              <h2 style={{ fontFamily: 'Bricolage, sans-serif', color: 'var(--ink)', margin: '4px 0 12px' }}>
                {rel.title}
              </h2>
              <ul style={{ paddingLeft: 18, color: 'var(--soft)', lineHeight: 1.75 }}>
                {rel.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
