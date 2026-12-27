'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CommandChip } from './CommandChip';

interface Job {
  id: string;
  repo: string;
  pr: number;
  scope: string;
  state: string;
  step: string;
  attempts: number;
  created: string;
  updated: string;
  deadline: string;
  baseline: string;
  candidate: string;
  inputs?: string[];
  runner: string;
  published: boolean;
  result?: {
    verified: boolean;
    runtime: string;
    flags: string[];
    recordedAt: string;
    commands: string[];
    coverage?: { before: number; after: number };
    rows: Array<{
      name: string;
      baseline: string;
      candidate: string;
      before?: number;
      after?: number;
      outcome: string;
    }>;
    readiness: { points: number; incomplete: boolean; factors: Array<[string, number, boolean | null]> };
  };
}
type ResponseData = { enabled: boolean; connected: boolean; mode?: string; jobs: Job[] };
const steps: Record<string, string> = {
  queued: 'Waiting for GitHub Actions',
  preparing: 'Dispatching GitHub Actions workflow',
  baseline: 'Checking baseline',
  candidate: 'Checking candidate',
  'retry-baseline': 'Rechecking baseline failure',
  'retry-candidate': 'Rechecking candidate failure',
  reporting: 'Publishing evidence',
  timeout: 'Time limit reached',
  unavailable: 'Runner or dependencies unavailable',
  'dispatch-failed': 'Could not trigger workflow',
  'access-or-revision-changed': 'Access or revision changed',
  'revision-changed': 'The PR changed',
  cancelled: 'Cancelled by the owner',
  finished: 'Checks finished',
};
const active = (j: Job) => ['running', 'queued'].includes(j.state);
async function request(action: string, id?: string, signal?: AbortSignal) {
  const response = await fetch('/api/verification/jobs', {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, id }),
  });
  if (!response.ok) throw Error();
  return response.json();
}
export function VerificationJobs() {
  const [data, setData] = useState<ResponseData>();
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      let delay = 30000;
      try {
        const result: ResponseData = await request('list', undefined, controller.signal);
        if (controller.signal.aborted) return;
        setData(result);
        setError('');
        if (result.jobs.some(active)) delay = 4000;
      } catch {
        if (!controller.signal.aborted) {
          setData(undefined);
          setError('Could not refresh verification. Retrying automatically.');
        }
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(poll, delay);
      }
    };
    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [refresh]);
  async function cancel(id: string) {
    setBusy(id);
    try {
      await request('cancel', id);
    } catch {
      setError('Unable to cancel. This run may have finished.');
    } finally {
      setBusy('');
      setRefresh((n) => n + 1);
    }
  }
  return (
    <section
      aria-label="Verification"
      className="app-card"
      style={{ marginBottom: 20, overflowWrap: 'anywhere' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>Verification</h2>
        <button type="button" className="button small outline" onClick={() => setRefresh((n) => n + 1)}>
          Refresh runs
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {data && !data.enabled && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 10 }}>
          <p className="app-stat-meta" style={{ margin: 0 }}>
            Isolated verification is available on Pro and above with a connected personal installation.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link className="button primary small" href="/checkout?plan=pro">
              Upgrade to Pro
            </Link>
            <Link className="button outline small" href="/pricing">
              Compare plans
            </Link>
          </div>
        </div>
      )}
      {data?.enabled && (
        <>
          <p className="app-stat-meta">
            {data.connected ? 'GitHub Actions runner ready' : 'Verification unavailable'} · Run{' '}
            <code>!prix verify --setup</code> once per repo, then <code>!prix verify</code> or{' '}
            <code>!prix verify --full</code> on an open PR. Runs on the repository&apos;s own GitHub Actions
            minutes.
          </p>
          {!data.jobs.length && (
            <div style={{ padding: '12px 0 4px' }}>
              <p className="app-stat-meta" style={{ margin: '0 0 10px' }}>
                No recent runs for selected repositories. Comment one of these commands on an open PR to start:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <CommandChip command="!prix verify --setup" />
                <CommandChip command="!prix verify" />
                <CommandChip command="!prix verify --full" />
              </div>
            </div>
          )}
          {data.jobs.map((job) => {
            const running = active(job),
              result = job.result;
            const elapsed = Math.max(
              0,
              Math.floor(((running ? Date.now() : Date.parse(job.updated)) - Date.parse(job.created)) / 1000),
            );
            return (
              <article key={job.id} style={{ padding: '16px 0', borderTop: '1px solid #8884' }}>
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <a
                    href={'https://github.com/' + job.repo + '/pull/' + job.pr}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <strong>
                      {job.repo} #{job.pr}
                    </strong>
                  </a>
                  <span className={'app-badge ' + (result?.verified ? 'app-badge-green' : '')}>
                    {result?.verified ? 'Full suite verified' : job.state}
                  </span>
                  <span>
                    {job.scope} · {job.runner} · {elapsed}s
                  </span>
                  {running && (
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() => void cancel(job.id)}
                      className="button small outline"
                    >
                      {busy === job.id ? 'Cancelling…' : 'Cancel run'}
                    </button>
                  )}
                </div>
                <p aria-live="polite">
                  {steps[job.step] || job.step} · {job.attempts}/2 attempts ·{' '}
                  <code>
                    {job.baseline.slice(0, 8)} → {job.candidate.slice(0, 8)}
                  </code>
                </p>
                {running && (
                  <p className="app-stat-meta">
                    Deadline {new Date(job.deadline).toLocaleTimeString()} · Remaining work ends with
                    freshness checks and publication.
                  </p>
                )}
                {result && (
                  <>
                    {result.flags.map((f) => (
                      <p key={f}>
                        <strong>{f}</strong>
                      </p>
                    ))}
                    <details>
                      <summary>
                        Readiness {result.readiness.points}/100{' '}
                        {result.readiness.incomplete ? '· incomplete' : ''} · View checks
                      </summary>
                      <p>
                        {result.runtime} · {new Date(result.recordedAt).toLocaleString()}
                      </p>
                      <p>
                        {result.coverage
                          ? 'Suite line coverage · ' +
                            result.coverage.before +
                            '% → ' +
                            result.coverage.after +
                            '%'
                          : 'Comparable coverage unavailable'}
                      </p>
                      {job.inputs && <p>Merge inputs {job.inputs.join(' + ')}</p>}
                      <div className="app-table-scroll" tabIndex={0} role="region" aria-label="Verification check comparison">
                        <table>
                          <thead>
                            <tr>
                              <th>Check</th>
                              <th>Baseline</th>
                              <th>Candidate</th>
                              <th>Outcome</th>
                            </tr>
                          </thead>
                          <tbody>
                            {result.rows.map((row) => (
                              <tr key={row.name}>
                                <td>{row.name}</td>
                                <td>
                                  {row.baseline} {row.before}
                                </td>
                                <td>
                                  {row.candidate} {row.after}
                                </td>
                                <td>{row.outcome}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <ul>
                        {result.readiness.factors.map(([name, weight, ok]) => (
                          <li key={name}>
                            {name} · {ok === null ? 'unassessed' : (ok ? weight : 0) + '/' + weight}
                          </li>
                        ))}
                      </ul>
                      {result.commands?.map((c) => (
                        <p key={c}>
                          <code>{c}</code>
                        </p>
                      ))}
                      <p>
                        Scores never override failed checks or branch protections.{' '}
                        {!job.published && 'GitHub comment delivery unconfirmed.'}
                      </p>
                    </details>
                  </>
                )}
              </article>
            );
          })}
        </>
      )}
    </section>
  );
}
