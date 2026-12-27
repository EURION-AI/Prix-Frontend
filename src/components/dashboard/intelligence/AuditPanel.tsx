'use client';

import { useState } from 'react';
import {
  apiPost,
  type AuditRow,
  type AuditScope,
  type FindingRow,
  type NoticeFn,
  type RepoPayload,
  type RunActionFn,
} from './types';

export function AuditsListPanel({
  repoPayload,
  repoFullName,
  audits,
  busy,
  runAction,
  setNotice,
  onSelectAudit,
  onRefresh,
}: {
  repoPayload: RepoPayload;
  repoFullName: string;
  audits: AuditRow[];
  busy: string;
  runAction: RunActionFn;
  setNotice: NoticeFn;
  onSelectAudit: (auditId: string) => void;
  onRefresh: () => Promise<void>;
}) {
  const [auditScope, setAuditScope] = useState<AuditScope>('full');
  const [compareFrom, setCompareFrom] = useState('');
  const [compareTo, setCompareTo] = useState('');
  const [compareResult, setCompareResult] = useState<any>(null);

  const downloadMarkdown = async (auditId: string) => {
    await runAction('download', async () => {
      const data = await apiPost('intelligence/audits', { ...repoPayload, action: 'download', auditId });
      const blob = new Blob([data.markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename || 'prix-audit.md';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice({ kind: 'ok', text: 'Downloaded audit Markdown report.' });
    });
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 14 }}>
        <select aria-label="Audit scope" className="app-select" style={{ width: 'auto' }} value={auditScope} onChange={(e) => setAuditScope(e.target.value as AuditScope)}>
          <option value="full">Full audit</option>
          <option value="performance">Performance</option>
          <option value="dependencies">Dependencies</option>
          <option value="database">Database</option>
          <option value="architecture">Architecture</option>
        </select>
        <button
          type="button"
          className="button primary small"
          disabled={Boolean(busy)}
          onClick={() => void runAction('run-audit', async () => {
            const res = await apiPost('intelligence/audits', { ...repoPayload, action: 'run', scope: auditScope });
            onSelectAudit(res.auditId || '');
            await onRefresh();
            setNotice({ kind: 'ok', text: `Audit completed (${res.findingsCount ?? 0} findings).` });
          })}
        >
          {busy === 'run-audit' ? 'Running audit…' : 'Run Health Audit'}
        </button>
        <button type="button" className="button outline small" disabled={Boolean(busy)} onClick={() => void onRefresh()}>
          Refresh
        </button>
      </div>

      {audits.length === 0 ? (
        <p className="app-stat-meta">No audits yet for {repoFullName}. Run an audit or comment <code>!prix audit</code> on a PR.</p>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {audits.map((a) => (
            <article key={a.id} style={{ padding: 12, border: '1px solid #8883', borderRadius: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <div>
                  <strong>{a.scope}</strong> · <code>{String(a.commit_sha).slice(0, 8)}</code> ·{' '}
                  <span className={`app-badge ${a.status === 'completed' ? 'app-badge-green' : ''}`}>{a.status}</span>{' '}
                  <span>{a.findings_count} findings</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" className="button outline small" onClick={() => onSelectAudit(a.id)}>
                    View Findings
                  </button>
                  <button type="button" className="button outline small" disabled={Boolean(busy)} onClick={() => void downloadMarkdown(a.id)}>
                    Download .md
                  </button>
                  {['queued', 'running'].includes(a.status) && (
                    <button
                      type="button"
                      className="button outline small"
                      disabled={Boolean(busy)}
                      onClick={() => void runAction('cancel-audit', async () => {
                        await apiPost('intelligence/audits', { ...repoPayload, action: 'cancel', auditId: a.id });
                        await onRefresh();
                      })}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
              <p className="app-stat-meta" style={{ margin: '4px 0 0' }}>
                {new Date(a.created_at).toLocaleString()}
                {a.diff_summary?.newCount !== undefined && ` · +${a.diff_summary.newCount} new · ${a.diff_summary.resolvedCount} resolved · ${a.diff_summary.unchangedCount} unchanged`}
              </p>
            </article>
          ))}
        </div>
      )}

      {audits.length >= 2 && (
        <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #8883' }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>Compare Audits</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <select className="app-select" style={{ width: 'auto' }} value={compareFrom} onChange={(e) => setCompareFrom(e.target.value)}>
              <option value="">Baseline audit…</option>
              {audits.map((a) => <option key={a.id} value={a.id}>{a.scope} ({a.commit_sha.slice(0, 7)})</option>)}
            </select>
            <select className="app-select" style={{ width: 'auto' }} value={compareTo} onChange={(e) => setCompareTo(e.target.value)}>
              <option value="">Target audit…</option>
              {audits.map((a) => <option key={a.id} value={a.id}>{a.scope} ({a.commit_sha.slice(0, 7)})</option>)}
            </select>
            <button
              type="button"
              className="button outline small"
              disabled={!compareFrom || !compareTo || Boolean(busy)}
              onClick={() => void runAction('compare', async () => {
                const res = await apiPost('intelligence/audits', { ...repoPayload, action: 'compare', fromAuditId: compareFrom, toAuditId: compareTo });
                setCompareResult(res);
              })}
            >
              Compare
            </button>
          </div>
          {compareResult && (
            <p className="app-stat-meta" style={{ marginTop: 8 }}>
              Added: <strong>{compareResult.added?.length ?? 0}</strong> · Resolved: <strong>{compareResult.resolved?.length ?? 0}</strong> · Unchanged: <strong>{compareResult.unchanged?.length ?? 0}</strong>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function FindingsPanel({
  repoPayload,
  findings,
  busy,
  runAction,
  setNotice,
  onRefresh,
}: {
  repoPayload: RepoPayload;
  findings: FindingRow[];
  busy: string;
  runAction: RunActionFn;
  setNotice: NoticeFn;
  onRefresh: () => Promise<void>;
}) {
  const [severityFilter, setSeverityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusReason, setStatusReason] = useState<Record<string, string>>({});

  const filteredFindings = findings.filter((f) => {
    if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
    if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
    return true;
  });
  const categories = Array.from(new Set(findings.map((f) => f.category))).sort();

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <select aria-label="Filter by severity" className="app-select" style={{ width: 'auto' }} value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="all">All severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          <option value="info">Info</option>
        </select>
        <select aria-label="Filter by category" className="app-select" style={{ width: 'auto' }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {filteredFindings.length === 0 ? (
        <p className="app-stat-meta">No findings match the current filter.</p>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {filteredFindings.map((f) => (
            <article key={f.id} style={{ padding: 12, border: '1px solid #8883', borderRadius: 8 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <span className="app-badge">{f.severity}</span>
                <span className="app-badge">{f.classification}</span>
                <span className="app-badge">{f.status}</span>
                <strong>{f.title}</strong>
              </div>
              <p className="app-stat-meta" style={{ margin: '4px 0' }}>
                <code>{f.file_path}:{f.start_line}-{f.end_line}</code> · {f.category} · ID <code>{f.finding_key.slice(0, 8)}</code>
              </p>
              <p style={{ margin: '4px 0', fontSize: 13 }}>{f.evidence}</p>
              <p style={{ margin: '4px 0', fontSize: 13 }}><strong>Fix:</strong> {f.recommended_fix}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 8 }}>
                <input
                  className="app-input"
                  style={{ maxWidth: 260, padding: '4px 8px', fontSize: 12 }}
                  placeholder="Reason for status change…"
                  value={statusReason[f.id] || ''}
                  onChange={(e) => setStatusReason((prev) => ({ ...prev, [f.id]: e.target.value }))}
                />
                <button
                  type="button"
                  className="button outline small"
                  disabled={Boolean(busy)}
                  onClick={() => void runAction('fp-' + f.id, async () => {
                    await apiPost('intelligence/audits', {
                      ...repoPayload, action: 'update-finding', findingId: f.id,
                      status: 'false-positive', reason: statusReason[f.id] || 'Reviewed in dashboard',
                    });
                    await onRefresh();
                  })}
                >
                  Mark False Positive
                </button>
                <button
                  type="button"
                  className="button outline small"
                  disabled={Boolean(busy)}
                  onClick={() => void runAction('ar-' + f.id, async () => {
                    await apiPost('intelligence/audits', {
                      ...repoPayload, action: 'update-finding', findingId: f.id,
                      status: 'accepted-risk', reason: statusReason[f.id] || 'Accepted risk',
                    });
                    await onRefresh();
                  })}
                >
                  Accept Risk
                </button>
                {f.github_issue_url ? (
                  <a href={f.github_issue_url} target="_blank" rel="noopener noreferrer" className="button outline small">
                    View GitHub Issue
                  </a>
                ) : (
                  <button
                    type="button"
                    className="button outline small"
                    disabled={Boolean(busy)}
                    onClick={() => void runAction('issue-' + f.id, async () => {
                      if (!window.confirm(`Open a deduplicated GitHub issue for "${f.title}"?`)) return;
                      const created = await apiPost('intelligence/audits', {
                        ...repoPayload, action: 'create-issue', findingId: f.id, approved: true,
                      });
                      setNotice({ kind: 'ok', text: created.reused ? `Linked existing issue #${created.issueNumber}.` : `Opened issue #${created.issueNumber}.` });
                      await onRefresh();
                    })}
                  >
                    Create Issue
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
