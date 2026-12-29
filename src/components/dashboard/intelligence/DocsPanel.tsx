'use client';

import { useEffect, useState } from 'react';
import { apiPost, type DocsProposal, type NoticeFn, type RepoPayload, type RunActionFn } from './types';

export function DocsPanel({
  repoPayload,
  docsProposals,
  previewDoc,
  busy,
  runAction,
  setPreviewDoc,
  setNotice,
  onRefresh,
}: {
  repoPayload: RepoPayload;
  docsProposals: DocsProposal[];
  previewDoc: DocsProposal | null;
  busy: string;
  runAction: RunActionFn;
  setPreviewDoc: (doc: DocsProposal | null) => void;
  setNotice: NoticeFn;
  onRefresh: () => Promise<void>;
}) {
  const [docsKind, setDocsKind] = useState<'gaps' | 'readme' | 'api' | 'architecture' | 'changelog'>('gaps');

  useEffect(() => {
    if (!previewDoc && docsProposals.length > 0) {
      const latest = docsProposals[0];
      setPreviewDoc(latest);
      if (['gaps', 'readme', 'api', 'architecture', 'changelog'].includes(latest.kind)) {
        setDocsKind(latest.kind as any);
      }
    }
  }, [docsProposals, previewDoc, setPreviewDoc]);

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <select aria-label="Documentation type" className="app-select" style={{ width: 'auto' }} value={docsKind} onChange={(e) => setDocsKind(e.target.value as any)}>
          <option value="gaps">Gap Analysis</option>
          <option value="readme">README</option>
          <option value="api">API Reference</option>
          <option value="architecture">Architecture Diagram</option>
          <option value="changelog">Changelog Draft</option>
        </select>
        <button
          type="button"
          className="button primary small"
          disabled={Boolean(busy)}
          onClick={() => void runAction('gen-docs', async () => {
            const res = await apiPost('intelligence/docs', { ...repoPayload, action: 'generate', kind: docsKind });
            setPreviewDoc(res.proposal);
            await onRefresh();
            setNotice({ kind: 'ok', text: `Generated preview for ${res.proposal.target_path}.` });
          })}
        >
          {busy === 'gen-docs' ? 'Generating…' : 'Generate Preview'}
        </button>
      </div>
      {docsProposals.map((p) => (
        <article key={p.id} style={{ padding: 10, border: '1px solid #8883', borderRadius: 8, marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <div>
              <strong>{p.kind}</strong> · <code>{p.target_path}</code> · <span className="app-badge">{p.status}</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="button outline small" onClick={() => setPreviewDoc(p)}>Preview</button>
              {p.pr_url ? (
                <a href={p.pr_url} target="_blank" rel="noopener noreferrer" className="button outline small">Open Draft PR</a>
              ) : (
                <button
                  type="button"
                  className="button outline small"
                  disabled={Boolean(busy)}
                  onClick={() => void runAction('pub-doc-' + p.id, async () => {
                    if (!window.confirm(`Open a draft PR updating ${p.target_path}?`)) return;
                    const pr = await apiPost('intelligence/docs', { ...repoPayload, action: 'propose-pr', proposalId: p.id, approved: true });
                    setNotice({ kind: 'ok', text: `Opened draft PR #${pr.prNumber}.` });
                    await onRefresh();
                  })}
                >
                  Approve Draft PR
                </button>
              )}
            </div>
          </div>
          <p className="app-stat-meta" style={{ margin: '4px 0 0' }}>{p.diff_summary}</p>
        </article>
      ))}
      {previewDoc && (
        <pre style={{ marginTop: 10, padding: 12, borderRadius: 8, background: 'rgba(0,0,0,0.06)', overflowX: 'auto', fontSize: 12 }}>
          {previewDoc.content_md}
        </pre>
      )}
    </div>
  );
}
