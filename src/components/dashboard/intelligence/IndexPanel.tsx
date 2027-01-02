'use client';

import { apiPost, type AuditScope, type NoticeFn, type RepoPayload, type RunActionFn } from './types';

export function IndexPanel({
  repoPayload,
  indexInfo,
  schedule,
  loading = false,
  schedFreq,
  schedScope,
  schedBudget,
  busy,
  setSchedFreq,
  setSchedScope,
  setSchedBudget,
  runAction,
  setNotice,
  onRefresh,
}: {
  repoPayload: RepoPayload;
  indexInfo: any;
  schedule: any;
  loading?: boolean;
  schedFreq: 'daily' | 'weekly' | 'biweekly' | 'paused';
  schedScope: AuditScope;
  schedBudget: string;
  busy: string;
  setSchedFreq: (v: 'daily' | 'weekly' | 'biweekly' | 'paused') => void;
  setSchedScope: (v: AuditScope) => void;
  setSchedBudget: (v: string) => void;
  runAction: RunActionFn;
  setNotice: NoticeFn;
  onRefresh: () => Promise<void>;
}) {
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ padding: 12, border: '1px solid #8883', borderRadius: 8 }}>
        <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>Repository Index Status</h3>
        <p className="app-stat-meta" style={{ margin: '0 0 8px' }}>
          {loading && !indexInfo
            ? 'Loading repository index status…'
            : indexInfo?.state
              ? `Indexed ${indexInfo.entryCount} files (${indexInfo.state.symbol_count} symbols) at ${String(indexInfo.commitSha).slice(0, 8)}${indexInfo.stale ? ' · stale relative to latest commit' : ''}`
              : 'Repository has not been indexed yet.'}
        </p>
        <button
          type="button"
          className="button primary small"
          disabled={Boolean(busy)}
          onClick={() => void runAction('reindex', async () => {
            const res = await apiPost('intelligence/index', { ...repoPayload, action: 'refresh' });
            await onRefresh();
            setNotice({ kind: 'ok', text: `Indexed ${res.totalEntries} files (${res.reusedCount} reused from blob cache, ${res.indexedCount} newly parsed).` });
          })}
        >
          {busy === 'reindex' ? 'Indexing…' : 'Refresh Incremental Index'}
        </button>
      </div>
      <div style={{ padding: 12, border: '1px solid #8883', borderRadius: 8 }}>
        <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>Scheduled Health Audits</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="app-select" style={{ width: 'auto' }} value={schedFreq} onChange={(e) => setSchedFreq(e.target.value as any)}>
            <option value="weekly">Weekly</option>
            <option value="daily">Daily</option>
            <option value="biweekly">Biweekly</option>
            <option value="paused">Paused</option>
          </select>
          <select className="app-select" style={{ width: 'auto' }} value={schedScope} onChange={(e) => setSchedScope(e.target.value as AuditScope)}>
            <option value="full">Full</option>
            <option value="performance">Performance</option>
            <option value="dependencies">Dependencies</option>
            <option value="database">Database</option>
            <option value="architecture">Architecture</option>
          </select>
          <input className="app-input" style={{ width: 118, minWidth: 100 }} type="number" min="0" max="2" step="0.05" aria-label="Max audit budget USD" value={schedBudget} onChange={(e) => setSchedBudget(e.target.value)} />
          <button
            type="button"
            className="button outline small"
            disabled={Boolean(busy)}
            onClick={() => void runAction('sched', async () => {
              await apiPost('intelligence/audits', {
                ...repoPayload, action: 'schedule', frequency: schedFreq, scope: schedScope,
                maxCostUsd: Number(schedBudget), enabled: schedFreq !== 'paused',
              });
              await onRefresh();
              setNotice({ kind: 'ok', text: 'Audit schedule saved.' });
            })}
          >
            Save Schedule
          </button>
        </div>
        {schedule?.next_run_at && (
          <p className="app-stat-meta" style={{ margin: '6px 0 0' }}>Next scheduled run: {new Date(schedule.next_run_at).toLocaleString()}</p>
        )}
      </div>
    </div>
  );
}
