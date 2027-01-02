'use client';

import { useCallback, useEffect, useState } from 'react';

interface RepoChoice { id: number; full_name: string }
interface AutonomousRunRow {
  id: string;
  kind: 'heal' | 'implement' | 'completeness' | 'coordinated';
  status: string;
  target_ref: string;
  base_sha: string;
  plan_hash: string;
  plan_json?: { summary?: string };
  max_iterations: number;
  iterations_used: number;
  max_files: number;
  max_cost_usd: number;
  cost_used_usd: number;
  pr_url?: string | null;
  created_at: string;
}

interface CompletenessResult {
  requirement: string;
  status: string;
  evidence: string[];
  gaps: string[];
}

async function callAutonomous(body: Record<string, unknown>, signal?: AbortSignal) {
  const res = await fetch('/api/autonomous/runs', {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `Request failed (${res.status})`);
  return json;
}

export function AutonomousRuns({ repos }: { repos: RepoChoice[] }) {
  const [selectedRepoId, setSelectedRepoId] = useState<number>(() => repos[0]?.id ?? 0);
  const activeRepo = repos.find((r) => r.id === selectedRepoId) ?? repos[0] ?? null;
  const [runs, setRuns] = useState<AutonomousRunRow[]>([]);
  const [commitSha, setCommitSha] = useState('');
  const [kind, setKind] = useState<'heal' | 'implement'>('heal');
  const [targetRef, setTargetRef] = useState('');
  const [summary, setSummary] = useState('');
  const [requirement, setRequirement] = useState('');
  const [completeness, setCompleteness] = useState<CompletenessResult | null>(null);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!activeRepo) return;
    try {
      const data = await callAutonomous(
        { action: 'list', repo: activeRepo.full_name, repositoryId: activeRepo.id },
        signal,
      );
      setRuns(Array.isArray(data.runs) ? data.runs : []);
      setCommitSha(typeof data.commitSha === 'string' ? data.commitSha : '');
    } catch (e: any) {
      if (!signal?.aborted) setNotice({ kind: 'warn', text: e?.message || 'Unable to load autonomous runs.' });
    }
  }, [activeRepo]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  if (!activeRepo) return null;

  const runAction = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setNotice(null);
    try { await fn(); }
    catch (e: any) { setNotice({ kind: 'warn', text: e?.message || 'Autonomous action failed.' }); }
    finally { setBusy(''); }
  };

  return (
    <section aria-label="Autonomous Runs" className="app-card" style={{ marginBottom: 24, overflowWrap: 'anywhere' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20 }}>Autonomous Runs</h2>
          <p className="app-stat-meta" style={{ margin: '2px 0 0' }}>
            Review bounded <code>!prix heal</code> and <code>!prix implement</code> plans pinned to exact commit SHA and plan hash before execution.
          </p>
        </div>
        <select
          aria-label="Select repository for autonomous runs"
          className="app-select"
          style={{ width: 'auto' }}
          value={activeRepo.id}
          onChange={(e) => { setSelectedRepoId(Number(e.target.value)); setCompleteness(null); }}
        >
          {repos.map((r) => <option key={r.id} value={r.id}>{r.full_name}</option>)}
        </select>
      </div>

      {notice && (
        <div role={notice.kind === 'warn' ? 'alert' : 'status'} className={`app-banner ${notice.kind === 'warn' ? 'app-banner-warn' : 'app-banner-ok'}`} style={{ marginBottom: 10 }}>
          <span>{notice.text}</span>
          <button type="button" className="button outline small" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}

      <form
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}
        onSubmit={(e) => {
          e.preventDefault();
          void runAction('plan', async () => {
            await callAutonomous({
              action: 'plan', repo: activeRepo.full_name, repositoryId: activeRepo.id,
              kind, targetRef: targetRef.trim() || 'manual', summary: summary.trim() || `Bounded ${kind} plan`,
            });
            setTargetRef('');
            setSummary('');
            await load();
            setNotice({ kind: 'ok', text: 'Plan created and awaiting explicit approval.' });
          });
        }}
      >
        <select aria-label="Autonomous workflow kind" className="app-select" style={{ width: 'auto' }} value={kind} onChange={(e) => setKind(e.target.value as 'heal' | 'implement')}>
          <option value="heal">Self-Heal</option>
          <option value="implement">Implement Issue</option>
        </select>
        <input className="app-input" style={{ maxWidth: 160 }} placeholder="Ref (e.g. issue:42)" value={targetRef} onChange={(e) => setTargetRef(e.target.value)} />
        <input className="app-input" style={{ flex: '1 1 200px' }} placeholder="Summary of bounded change…" value={summary} onChange={(e) => setSummary(e.target.value)} />
        <button type="submit" className="button primary small" disabled={Boolean(busy)}>
          {busy === 'plan' ? 'Planning…' : 'Create Plan'}
        </button>
      </form>

      <form
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!requirement.trim()) return;
          void runAction('completeness', async () => {
            const res = await callAutonomous({
              action: 'completeness', repo: activeRepo.full_name, repositoryId: activeRepo.id, requirement,
            });
            setCompleteness(res.result || null);
          });
        }}
      >
        <input className="app-input" style={{ flex: '1 1 240px' }} placeholder="Trace feature completeness (e.g. billing checkout)…" value={requirement} onChange={(e) => setRequirement(e.target.value)} />
        <button type="submit" className="button outline small" disabled={!requirement.trim() || Boolean(busy)}>
          {busy === 'completeness' ? 'Tracing…' : 'Trace Completeness'}
        </button>
      </form>

      {completeness && (
        <div style={{ padding: 10, border: '1px solid #8883', borderRadius: 8, marginBottom: 12 }}>
          <div><strong>{completeness.requirement}</strong> · <span className="app-badge">{completeness.status}</span></div>
          {completeness.evidence.map((item) => <div key={item} className="app-stat-meta">✓ {item}</div>)}
          {completeness.gaps.map((item) => <div key={item} className="app-stat-meta">! {item}</div>)}
        </div>
      )}

      {runs.length === 0 ? (
        <p className="app-stat-meta">No autonomous runs for {activeRepo.full_name} yet.</p>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {runs.map((run) => {
            const stale = Boolean(commitSha && run.base_sha !== commitSha);
            return (
              <article key={run.id} style={{ padding: 12, border: '1px solid #8883', borderRadius: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  <div>
                    <strong>{run.kind}</strong> · <code>{run.target_ref.replace(/:+$/, '')}</code> ·{' '}
                    <span className={`app-badge ${run.status === 'completed' ? 'app-badge-green' : ''}`}>{run.status}</span>
                    {stale && run.status === 'awaiting_approval' && <span className="app-badge">stale SHA</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {run.status === 'awaiting_approval' && (
                      <button
                        type="button"
                        className="button primary small"
                        disabled={Boolean(busy) || stale}
                        onClick={() => void runAction('approve-' + run.id, async () => {
                          if (!window.confirm(`Approve ${run.kind} run pinned to commit ${run.base_sha.slice(0, 8)} and hash ${run.plan_hash.slice(0, 12)}?`)) return;
                          await callAutonomous({
                            action: 'approve', repo: activeRepo.full_name, repositoryId: activeRepo.id,
                            runId: run.id, planHash: run.plan_hash,
                          });
                          await load();
                          setNotice({ kind: 'ok', text: 'Run approved and queued for execution.' });
                        })}
                      >
                        Approve Plan
                      </button>
                    )}
                    {['planned', 'awaiting_approval', 'running'].includes(run.status) && (
                      <button
                        type="button"
                        className="button outline small"
                        disabled={Boolean(busy)}
                        onClick={() => void runAction('cancel-' + run.id, async () => {
                          await callAutonomous({ action: 'cancel', repo: activeRepo.full_name, repositoryId: activeRepo.id, runId: run.id });
                          await load();
                        })}
                      >
                        Cancel
                      </button>
                    )}
                    {run.pr_url && (
                      <a href={run.pr_url} target="_blank" rel="noopener noreferrer" className="button outline small">Draft PR</a>
                    )}
                  </div>
                </div>
                <p className="app-stat-meta" style={{ margin: '4px 0 0' }}>
                  {run.plan_json?.summary || 'Bounded plan'} · Commit <code>{run.base_sha.slice(0, 8)}</code> · Hash <code>{run.plan_hash.slice(0, 12)}</code> · Iterations {run.iterations_used}/{run.max_iterations} · Max {run.max_files} files
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
