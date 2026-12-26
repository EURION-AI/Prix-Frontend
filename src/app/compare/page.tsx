import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';

const ROWS = [
  ['Starting price', '$0 Free · $2.99 Starter', '$12–$30+/seat/mo', 'Manual engineer hours'],
  ['Multi-agent specialists', 'Yes (bug, security, perf)', 'Single pass', 'Depends on reviewer'],
  ['Downstream impact map', 'Yes (export blast radius)', 'Limited', 'Manual grep'],
  ['Hard budget cap protection', 'Yes (30% cap + :free fallback)', 'No', 'N/A'],
  ['Self-hosted / BYO OpenRouter', 'Yes', 'Rarely', 'N/A'],
  ['PR turnaround time', 'Seconds', 'Minutes', 'Hours / days'],
];

export default function ComparePage() {
  return (
    <AppShell>
      <div className="wrap">
        <div className="app-head">
          <div>
            <span className="app-eyebrow">Comparison</span>
            <h1 className="app-title">Why teams pick <em>PRIX</em></h1>
            <p className="app-subtitle">Agentic depth with predictable 30% budget-cap economics.</p>
          </div>
          <Link className="button primary small" href="/pricing">See plans</Link>
        </div>

        <div className="app-card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14.5 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line)' }}>
                <th style={{ padding: '14px 12px', color: 'var(--muted)' }}>Capability</th>
                <th style={{ padding: '14px 12px', color: 'var(--ink)' }}>PRIX AI</th>
                <th style={{ padding: '14px 12px', color: 'var(--soft)' }}>Legacy AI Reviewers</th>
                <th style={{ padding: '14px 12px', color: 'var(--soft)' }}>Manual Review</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([cap, prix, other, manual]) => (
                <tr key={cap} style={{ borderBottom: '1px solid var(--line)' }}>
                  <td style={{ padding: '14px 12px', color: 'var(--ink)', fontWeight: 500 }}>{cap}</td>
                  <td style={{ padding: '14px 12px', color: 'var(--green)', fontWeight: 600 }}>{prix}</td>
                  <td style={{ padding: '14px 12px', color: 'var(--soft)' }}>{other}</td>
                  <td style={{ padding: '14px 12px', color: 'var(--muted)' }}>{manual}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
