'use client';

import { useCallback, useEffect, useState } from 'react';

interface RepoChoice { id: number; full_name: string }
interface Workspace {
  id: string;
  name: string;
  description?: string | null;
  repositories: Array<{ repository_id: number; repo_full_name: string; role: string; approval_status: string; is_private: boolean }>;
  schemaSources: Array<{ id: string; provider: string; label: string; access_mode: string; status: string }>;
}

async function callConnected(endpoint: string, body: Record<string, unknown>, signal?: AbortSignal) {
  const res = await fetch(`/api/${endpoint}`, {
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

export function ConnectedApps({ repos }: { repos: RepoChoice[] }) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [wsName, setWsName] = useState('');
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);
  const [selectedWsId, setSelectedWsId] = useState('');
  const [selectedRepoId, setSelectedRepoId] = useState<number>(() => repos[0]?.id ?? 0);
  const [role, setRole] = useState<'producer' | 'consumer' | 'shared'>('producer');
  const [schemaLabel, setSchemaLabel] = useState('');
  const [schemaProvider, setSchemaProvider] = useState<'supabase' | 'postgres' | 'prisma' | 'drizzle' | 'mysql'>('supabase');
  const [impactTargets, setImpactTargets] = useState('');
  const [analysisOutput, setAnalysisOutput] = useState<{ label: string; payload: unknown } | null>(null);
  const activeRepo = repos.find((r) => r.id === selectedRepoId) ?? repos[0] ?? null;
  const activeRepoId = activeRepo?.id ?? 0;

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await callConnected('connected/workspaces', { action: 'list' }, signal);
      setWorkspaces(data.workspaces || []);
      if (!selectedWsId && data.workspaces?.[0]?.id) setSelectedWsId(data.workspaces[0].id);
    } catch (e: any) {
      if (!signal?.aborted) setNotice({ kind: 'warn', text: e?.message || 'Unable to load connected workspaces.' });
    }
  }, [selectedWsId]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setNotice(null);
    try { await fn(); }
    catch (e: any) { setNotice({ kind: 'warn', text: e?.message || 'Request failed.' }); }
    finally { setBusy(''); }
  };

  return (
    <section aria-label="Connected Apps" className="app-card" style={{ marginBottom: 24, overflowWrap: 'anywhere' }}>
      <h2 style={{ margin: '0 0 4px', fontSize: 20 }}>Connected Apps &amp; Contracts</h2>
      <p className="app-stat-meta" style={{ margin: '0 0 12px' }}>
        Explicitly link producer/consumer repositories and read-only schema metadata for cross-repo impact &amp; contract checks.
      </p>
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
          void run('create', async () => {
            const res = await callConnected('connected/workspaces', { action: 'create', name: wsName });
            setWsName('');
            setSelectedWsId(res.workspace.id);
            await load();
            setNotice({ kind: 'ok', text: `Created workspace "${res.workspace.name}".` });
          });
        }}
      >
        <input className="app-input" style={{ maxWidth: 280 }} placeholder="New workspace name (e.g. PRIX Full Stack)" value={wsName} onChange={(e) => setWsName(e.target.value)} />
        <button type="submit" className="button primary small" disabled={!wsName.trim() || Boolean(busy)}>Create Workspace</button>
      </form>

      {workspaces.length === 0 ? (
        <p className="app-stat-meta">No connected workspaces yet.</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12 }}>
          {workspaces.map((ws) => (
            <article key={ws.id} style={{ padding: 12, border: '1px solid #8883', borderRadius: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <strong>{ws.name}</strong>
                <button
                  type="button"
                  className="button outline small"
                  disabled={Boolean(busy)}
                  onClick={() => void run('del-' + ws.id, async () => {
                    if (!window.confirm(`Delete workspace "${ws.name}"?`)) return;
                    await callConnected('connected/workspaces', { action: 'delete', workspaceId: ws.id });
                    await load();
                  })}
                >
                  Delete
                </button>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                {ws.repositories.map((r) => (
                  <span key={r.repository_id} className={`app-badge ${r.approval_status === 'approved' ? 'app-badge-green' : ''}`}>
                    {r.repo_full_name} ({r.role} · {r.approval_status})
                    {r.approval_status === 'approved' && (
                      <button
                        type="button"
                        style={{ marginLeft: 6, background: 'none', border: 0, cursor: 'pointer', color: 'inherit' }}
                        aria-label={`Revoke ${r.repo_full_name}`}
                        onClick={() => void run('rev-' + r.repository_id, async () => {
                          await callConnected('connected/workspaces', { action: 'revoke-repo', workspaceId: ws.id, repositoryId: r.repository_id });
                          await load();
                        })}
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
                {ws.schemaSources.map((s) => (
                  <span key={s.id} className="app-badge">
                    {s.label} ({s.provider} · read-only)
                    <button
                      type="button"
                      style={{ marginLeft: 6, background: 'none', border: 0, cursor: 'pointer', color: 'inherit' }}
                      aria-label={`Disconnect ${s.label}`}
                      onClick={() => void run('disc-' + s.id, async () => {
                        await callConnected('connected/workspaces', { action: 'disconnect-schema', schemaId: s.id });
                        await load();
                      })}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                <select className="app-select" style={{ width: 'auto' }} value={activeRepoId} onChange={(e) => setSelectedRepoId(Number(e.target.value))}>
                  {repos.map((r) => <option key={r.id} value={r.id}>{r.full_name}</option>)}
                </select>
                <select className="app-select" style={{ width: 'auto' }} value={role} onChange={(e) => setRole(e.target.value as any)}>
                  <option value="producer">Producer</option>
                  <option value="consumer">Consumer</option>
                  <option value="shared">Shared</option>
                </select>
                <button
                  type="button"
                  className="button outline small"
                  disabled={Boolean(busy) || !activeRepo}
                  onClick={() => void run('link-' + ws.id, async () => {
                    if (!activeRepo) return;
                    await callConnected('connected/workspaces', {
                      action: 'connect-repo', workspaceId: ws.id, repo: activeRepo.full_name,
                      repositoryId: activeRepo.id, role, permissionScope: 'read_contracts', approve: true,
                    });
                    await load();
                    setNotice({ kind: 'ok', text: `Linked ${activeRepo.full_name} as ${role}.` });
                  })}
                >
                  Link Repo
                </button>
                <input className="app-input" style={{ maxWidth: 180 }} placeholder="Schema label…" value={schemaLabel} onChange={(e) => setSchemaLabel(e.target.value)} />
                <select className="app-select" style={{ width: 'auto' }} value={schemaProvider} onChange={(e) => setSchemaProvider(e.target.value as any)}>
                  <option value="supabase">Supabase</option>
                  <option value="postgres">PostgreSQL</option>
                  <option value="prisma">Prisma</option>
                  <option value="drizzle">Drizzle</option>
                  <option value="mysql">MySQL</option>
                </select>
                <button
                  type="button"
                  className="button outline small"
                  disabled={Boolean(busy) || !schemaLabel.trim()}
                  onClick={() => void run('schema-' + ws.id, async () => {
                    await callConnected('connected/workspaces', { action: 'add-schema', workspaceId: ws.id, provider: schemaProvider, label: schemaLabel });
                    setSchemaLabel('');
                    await load();
                    setNotice({ kind: 'ok', text: 'Read-only schema source added.' });
                  })}
                >
                  Add Schema
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {activeRepo && (
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #8883' }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>Connected Analysis ({activeRepo.full_name})</h3>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              className="app-input"
              style={{ maxWidth: 240 }}
              placeholder="Targets (e.g. api, auth, billing)"
              aria-label="Impact analysis targets"
              value={impactTargets}
              onChange={(e) => setImpactTargets(e.target.value)}
            />
            <button
              type="button"
              className="button outline small"
              disabled={Boolean(busy)}
              onClick={() => void run('impact', async () => {
                const targets = impactTargets.split(',').map((s) => s.trim()).filter(Boolean);
                const res = await callConnected('connected/analyze', {
                  action: 'impact', repo: activeRepo.full_name, repositoryId: activeRepo.id,
                  targets: targets.length ? targets : ['api', 'auth'],
                });
                setAnalysisOutput({ label: 'Impact Analysis', payload: res.report });
              })}
            >
              {busy === 'impact' ? 'Analyzing…' : 'Impact'}
            </button>
            <button
              type="button"
              className="button outline small"
              disabled={Boolean(busy)}
              onClick={() => void run('contracts', async () => {
                const res = await callConnected('connected/analyze', {
                  action: 'contracts', repo: activeRepo.full_name, repositoryId: activeRepo.id, expectations: [],
                });
                setAnalysisOutput({ label: 'API Contracts', payload: res.report });
              })}
            >
              {busy === 'contracts' ? 'Checking…' : 'Contracts'}
            </button>
            <button
              type="button"
              className="button outline small"
              disabled={Boolean(busy)}
              onClick={() => void run('release', async () => {
                const res = await callConnected('connected/analyze', {
                  action: 'release-readiness', repo: activeRepo.full_name, repositoryId: activeRepo.id, environment: 'staging',
                });
                setAnalysisOutput({ label: 'Release Readiness (staging)', payload: res.report });
              })}
            >
              {busy === 'release' ? 'Assessing…' : 'Release Readiness'}
            </button>
          </div>
          {analysisOutput && (
            <details open style={{ marginTop: 10 }}>
              <summary>{analysisOutput.label}</summary>
              <pre style={{ marginTop: 6, padding: 10, borderRadius: 8, background: 'rgba(0,0,0,0.06)', overflowX: 'auto', fontSize: 12 }}>
                {JSON.stringify(analysisOutput.payload, null, 2)}
              </pre>
            </details>
          )}
        </div>
      )}
    </section>
  );
}
