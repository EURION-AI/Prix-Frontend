'use client';

import { useState } from 'react';
import { apiPost, type MemoryRow, type NoticeFn, type RepoPayload, type RunActionFn } from './types';

export function MemoryPanel({
  repoPayload,
  memories,
  loading = false,
  busy,
  runAction,
  setNotice,
  onRefresh,
}: {
  repoPayload: RepoPayload;
  memories: MemoryRow[];
  loading?: boolean;
  busy: string;
  runAction: RunActionFn;
  setNotice: NoticeFn;
  onRefresh: () => Promise<void>;
}) {
  const [newRuleText, setNewRuleText] = useState('');
  const [newRuleCategory, setNewRuleCategory] = useState('convention');

  const exportMemories = async () => {
    await runAction('export-mem', async () => {
      const data = await apiPost('intelligence/memory', { ...repoPayload, action: 'export' });
      const blob = new Blob([JSON.stringify(data.memories || [], null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prix-memory-${repoPayload.repo.replace('/', '-')}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice({ kind: 'ok', text: 'Exported repository memories.' });
    });
  };

  return (
    <div>
      <form
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}
        onSubmit={(e) => {
          e.preventDefault();
          void runAction('add-mem', async () => {
            await apiPost('intelligence/memory', {
              ...repoPayload, action: 'propose', category: newRuleCategory, ruleText: newRuleText, approve: true,
            });
            setNewRuleText('');
            await onRefresh();
            setNotice({ kind: 'ok', text: 'Memory rule saved.' });
          });
        }}
      >
        <select aria-label="Memory category" className="app-select" style={{ width: 'auto' }} value={newRuleCategory} onChange={(e) => setNewRuleCategory(e.target.value)}>
          <option value="convention">Convention</option>
          <option value="architecture">Architecture</option>
          <option value="library">Library</option>
          <option value="business">Business Rule</option>
          <option value="security">Security</option>
          <option value="testing">Testing</option>
          <option value="pattern">Pattern</option>
        </select>
        <input
          className="app-input"
          style={{ flex: '1 1 260px' }}
          placeholder="Add repository rule (e.g. All billing mutations require transactions)"
          value={newRuleText}
          onChange={(e) => setNewRuleText(e.target.value)}
        />
        <button type="submit" className="button primary small" disabled={!newRuleText.trim() || Boolean(busy)}>
          Save Rule
        </button>
        <button type="button" className="button outline small" disabled={Boolean(busy)} onClick={() => void exportMemories()}>
          Export JSON
        </button>
      </form>
      {loading && memories.length === 0 ? (
        <p className="app-stat-meta">Loading repository memories…</p>
      ) : memories.length === 0 ? (
        <p className="app-stat-meta">No stored memories for this repository yet. Use <code>!prix remember &lt;rule&gt;</code> or add one above.</p>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {memories.map((m) => (
            <article key={m.id} style={{ padding: 10, border: '1px solid #8883', borderRadius: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <div>
                  <span className="app-badge">{m.category}</span>{' '}
                  <span className={`app-badge ${m.status === 'approved' ? 'app-badge-green' : ''}`}>{m.status}</span>{' '}
                  <span>{m.ruleText}</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {m.status === 'proposed' && (
                    <>
                      <button type="button" className="button outline small" onClick={() => void runAction('app-' + m.id, async () => { await apiPost('intelligence/memory', { ...repoPayload, action: 'approve', id: m.id }); await onRefresh(); })}>Approve</button>
                      <button type="button" className="button outline small" onClick={() => void runAction('rej-' + m.id, async () => { await apiPost('intelligence/memory', { ...repoPayload, action: 'reject', id: m.id }); await onRefresh(); })}>Reject</button>
                    </>
                  )}
                  {m.status === 'approved' && (
                    <button type="button" className="button outline small" onClick={() => void runAction('dis-' + m.id, async () => { await apiPost('intelligence/memory', { ...repoPayload, action: 'disable', id: m.id }); await onRefresh(); })}>Disable</button>
                  )}
                  <button type="button" className="button outline small" onClick={() => void runAction('del-' + m.id, async () => { await apiPost('intelligence/memory', { ...repoPayload, action: 'delete', id: m.id }); await onRefresh(); })}>Delete</button>
                </div>
              </div>
              <p className="app-stat-meta" style={{ margin: '4px 0 0' }}>
                Proposed by @{m.proposedByLogin}
                {m.approvedByLogin && ` · Approved by @${m.approvedByLogin}`}
                {` · Influenced ${m.hitCount} finding(s)`}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
