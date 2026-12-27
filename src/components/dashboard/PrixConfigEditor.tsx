'use client';

import {useRef, useState} from 'react';

export function PrixConfigEditor({repo, repositoryId}: {repo: string; repositoryId: number}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState('');
  const [baseSha, setBaseSha] = useState('');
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
    }
    try {
      const response = await fetch('/api/github/config', {
        method: 'POST', credentials: 'include',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action, repo, repositoryId, baseSha, text}),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Unable to load settings.');
        return;
      }
      if (action === 'read') {
        setText(data.text);
        setBaseSha(data.baseSha);
      }
      setError(data.warning || '');
      if (data.config) setEffective(JSON.stringify(data.config, null, 2));
      if (action === 'propose') {
        const root = 'https://github.com/' + repo + '/pull/';
        if (typeof data.url !== 'string' || !data.url.startsWith(root) || !/^\d+$/.test(data.url.slice(root.length))) throw Error();
        setUrl(data.url);
      }
    } catch {
      setError('Could not reach repository settings. Please retry.');
    } finally { setBusy(false); }
  }

  return <>
    <button type="button" className="button small outline" disabled={busy}
      onClick={() => {dialog.current?.showModal(); void submit('read');}}>Configure PRIX</button>
    <dialog ref={dialog} aria-label={'Configure '+repo} style={{width:'min(620px, 94vw)', border:0, borderRadius:18, padding:24, color:'var(--ink)'}}>
      <h2>{repo}</h2>
      <p>Review settings in <code>.prix.yml</code>. Changes take effect after merging the draft pull request.</p>
      <p>Use <code>!prix ci</code> for diagnosis or <code>!prix test</code> for an unverified test proposal. Each test request uses one fix allowance.</p>
      <textarea aria-label=".prix.yml" rows={15} spellCheck={false} disabled={busy || !baseSha}
        style={{width:'100%',boxSizing:'border-box',fontFamily:'monospace',padding:12,borderRadius:8}}
        value={text} onChange={e=>{setText(e.target.value); setEffective(''); setError(''); setUrl('');}}/>
      {busy && <p role="status">Contacting GitHub…</p>}
      {error && <p role="alert">{error}</p>}
      {effective && <details><summary>Effective settings</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{effective}</pre></details>}
      {url && <p><a href={url} target="_blank" rel="noopener noreferrer">View draft pull request ↗</a></p>}
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:16}}>
        <button className="button small outline" type="button" disabled={busy || !baseSha} onClick={()=>void submit('validate')}>Validate</button>
        <button className="button small dark" type="button" disabled={busy || !baseSha || !effective || !!url} onClick={()=>void submit('propose')}>Open draft PR</button>
        <button className="button small outline" type="button" onClick={()=>dialog.current?.close()}>Close</button>
      </div>
    </dialog>
  </>;
}
