'use client';

import { useRef, useState } from 'react';

export function PrixConfigEditor({ repo, repositoryId }: { repo: string; repositoryId: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState('');
  const [baseSha, setBaseSha] = useState('');
  const [isEmptyRepo, setIsEmptyRepo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [effective, setEffective] = useState('');
  const [url, setUrl] = useState('');

  async function submit(action: 'read' | 'validate' | 'propose') {
    if (busy) return;
    setBusy(true);
    setError('');
    setUrl('');
    setEffective('');
    if (action === 'read') {
      setBaseSha('');
      setText('');
      setIsEmptyRepo(false);
    }
    try {
      const response = await fetch('/api/github/config', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, repo, repositoryId, baseSha, text }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Unable to load settings.');
        return;
      }
      if (action === 'read') {
        setText(data.text || '');
        setBaseSha(data.baseSha || '');
        setIsEmptyRepo(Boolean(data.empty));
      } else if (data.empty !== undefined) {
        setIsEmptyRepo(Boolean(data.empty));
      }
      setError(data.warning || '');
      if (data.config) setEffective(JSON.stringify(data.config, null, 2));
      if (action === 'propose') {
        const root = 'https://github.com/' + repo + '/pull/';
        if (typeof data.url !== 'string' || !data.url.startsWith(root) || !/^\d+$/.test(data.url.slice(root.length))) {
          throw Error();
        }
        setUrl(data.url);
      }
    } catch {
      setError('Could not reach repository settings. Please retry.');
    } finally {
      setBusy(false);
    }
  }

  const canEdit = !busy && (Boolean(baseSha) || isEmptyRepo);

  return (
    <>
      <button
        type="button"
        className="button small outline"
        disabled={busy}
        onClick={() => {
          dialog.current?.showModal();
          void submit('read');
        }}
      >
        Configure PRIX
      </button>
      <dialog
        ref={dialog}
        className="app-config-dialog"
        aria-label={'Configure ' + repo}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="app-config-dialog-head">
          <div style={{ minWidth: 0 }}>
            <div className="app-stat-label">Repository configuration</div>
            <h2 className="app-config-dialog-title">{repo}</h2>
          </div>
          <button
            type="button"
            className="button small outline"
            onClick={() => dialog.current?.close()}
            aria-label="Close configuration dialog"
          >
            ✕
          </button>
        </div>

        <p className="app-subtitle" style={{ fontSize: 13, margin: '0 0 8px' }}>
          Review settings in <code>.prix.yml</code>. Changes take effect after merging the draft pull request.
        </p>
        <p className="app-stat-meta" style={{ fontSize: 12.5, margin: '0 0 14px' }}>
          Use <code>!prix ci</code> for diagnosis or <code>!prix test</code> for an unverified test proposal. Each test request uses one fix allowance.
        </p>

        <textarea
          aria-label=".prix.yml"
          className="app-textarea"
          rows={14}
          spellCheck={false}
          disabled={!canEdit}
          style={{ fontFamily: 'var(--mono)', fontSize: 12.5, lineHeight: 1.5, marginBottom: 12 }}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setEffective('');
            setError('');
            setUrl('');
          }}
        />

        {busy && (
          <p role="status" className="app-stat-meta" style={{ margin: '0 0 10px' }}>
            Contacting GitHub…
          </p>
        )}

        {error && (
          <div role="alert" className="app-banner app-banner-warn" style={{ marginBottom: 12, padding: '10px 14px', fontSize: 13 }}>
            <span>{error}</span>
          </div>
        )}

        {effective && (
          <details style={{ marginBottom: 12 }}>
            <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
              Effective settings
            </summary>
            <pre
              style={{
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                fontFamily: 'var(--mono)',
                fontSize: 12,
                padding: 12,
                marginTop: 8,
                borderRadius: 10,
                background: 'var(--wash)',
                border: '1px solid var(--line)',
              }}
            >
              {effective}
            </pre>
          </details>
        )}

        {url && (
          <div className="app-banner app-banner-ok" style={{ marginBottom: 12, padding: '10px 14px', fontSize: 13 }}>
            <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink)', fontWeight: 600 }}>
              View draft pull request ↗
            </a>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end', marginTop: 14 }}>
          <button className="button small outline" type="button" onClick={() => dialog.current?.close()}>
            Close
          </button>
          <button
            className="button small outline"
            type="button"
            disabled={!canEdit}
            onClick={() => void submit('validate')}
          >
            Validate
          </button>
          <button
            className="button small dark"
            type="button"
            disabled={busy || !baseSha || isEmptyRepo || !effective || Boolean(url)}
            onClick={() => void submit('propose')}
          >
            Open draft PR
          </button>
        </div>
      </dialog>
    </>
  );
}
