'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface EntitlementCapabilities {
  plan: string;
  displayName: string;
  publicRepos: boolean;
  privateRepos: boolean;
  maxSelectedRepos: number | null;
  maxConcurrentJobs: number;
  retentionDays: number;
  features: Record<string, boolean>;
}

interface EntitlementsResponse {
  plan: string;
  displayName: string;
  reviewsMonthly: number;
  reviewsDaily: number;
  fixesMonthly: number;
  plansMonthly: number;
  combinedMonthly: number;
  resetAt: string | null;
  capabilities: EntitlementCapabilities;
}

const FEATURE_LABELS: Record<string, string> = {
  ai_review: 'AI Review',
  ai_fix: 'AI Fix',
  issue_plan: 'Issue Planning',
  merge_resolution: 'Merge Helper',
  test_generation: 'Test Generation',
  ci_analysis: 'CI Diagnosis',
  ci_fix: 'CI Repair',
  verification: 'Isolated Verification',
  private_repos: 'Private Repos',
  repo_index: 'Repo Index',
  repo_audit: 'Health Audits',
  repo_memory: 'Repo Memory',
  repo_chat: 'Repo Chat',
  auto_docs: 'Auto Docs',
  pr_walkthrough: 'PR Walkthrough',
  scheduled_audits: 'Scheduled Audits',
  cross_repo: 'Connected Apps',
  db_aware_reviews: 'DB-Aware Reviews',
  autonomous_heal: 'Self-Healing PRs',
  issue_implement: 'Issue Implement',
  feature_completeness: 'Completeness Audit',
  organizations: 'Organizations',
  team_standards: 'Team Standards',
  team_analytics: 'Team Analytics',
};

export function EntitlementsCard() {
  const [data, setData] = useState<EntitlementsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const res = await fetch('/api/entitlements', {
          method: 'GET',
          credentials: 'include',
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error('Unable to load plan capabilities.');
        }
        const json = (await res.json()) as EntitlementsResponse;
        if (!controller.signal.aborted) {
          setData(json);
          setError(null);
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setError('Plan capabilities temporarily unavailable.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <section className="app-card" style={{ marginBottom: 24 }} aria-busy="true">
        <div className="app-stat-label">Plan Capabilities</div>
        <p className="app-subtitle" style={{ margin: '6px 0 0', fontSize: 13 }}>
          Loading enabled features…
        </p>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="app-card" style={{ marginBottom: 24 }}>
        <div className="app-stat-label">Plan Capabilities</div>
        <p className="app-subtitle" style={{ margin: '6px 0 0', fontSize: 13 }}>
          {error || 'Capabilities unavailable.'}
        </p>
      </section>
    );
  }

  const entries = Object.entries(data.capabilities.features || {});
  const enabledCount = entries.filter(([, on]) => on).length;
  const visibleEntries = expanded ? entries : entries.slice(0, 8);
  const canUpgrade = data.plan === 'free' || data.plan === 'starter';

  return (
    <section className="app-card" style={{ marginBottom: 24 }} aria-label="Plan capabilities">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div className="app-stat-label">Plan Capabilities · {data.displayName}</div>
          <p className="app-subtitle" style={{ margin: '4px 0 0', fontSize: 13 }}>
            {enabledCount}/{entries.length} features enabled · {data.capabilities.maxConcurrentJobs} concurrent job
            {data.capabilities.maxConcurrentJobs === 1 ? '' : 's'} · {data.capabilities.retentionDays}-day retention
            {data.capabilities.privateRepos ? ' · Private repos included' : ' · Public repos only'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link className="button outline small" href="/dashboard/plan">
            Features &amp; commands ↗
          </Link>
          {canUpgrade && (
            <Link className="button primary small" href="/checkout?plan=pro">
              Upgrade to Pro
            </Link>
          )}
          {entries.length > 8 && (
            <button
              type="button"
              className="button outline small"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? 'Show less' : `Show all ${entries.length}`}
            </button>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          marginTop: 12,
        }}
      >
        {visibleEntries.map(([key, enabled]) => (
          <span
            key={key}
            className="app-badge"
            style={{
              fontSize: 11,
              fontWeight: 600,
              padding: '4px 9px',
              borderRadius: 999,
              background: enabled ? 'rgba(184, 220, 20, 0.2)' : 'rgba(48, 22, 49, 0.08)',
              color: enabled ? 'var(--ink)' : 'var(--soft)',
              border: enabled ? '1px solid rgba(184, 220, 20, 0.5)' : '1px solid transparent',
            }}
          >
            {enabled ? '✓ ' : '— '}
            {FEATURE_LABELS[key] || key}
          </span>
        ))}
      </div>
    </section>
  );
}
