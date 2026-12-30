'use client';

import { useState, type ReactNode } from 'react';
import { apiPost, type ChatConversation, type ChatMessage, type RepoPayload, type RunActionFn } from './types';

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let idx = 0;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**') && tok.endsWith('**')) {
      nodes.push(<strong key={`${keyPrefix}-b-${idx++}`}>{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith('`') && tok.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          style={{
            padding: '1px 5px',
            borderRadius: 4,
            background: 'rgba(120,120,140,0.14)',
            fontFamily: 'var(--mono)',
            fontSize: '0.92em',
          }}
        >
          {tok.slice(1, -1)}
        </code>,
      );
    } else if (tok.startsWith('[')) {
      const lm = tok.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (lm) {
        nodes.push(
          <a key={`${keyPrefix}-a-${idx++}`} href={lm[2]} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>
            {lm[1]}
          </a>,
        );
      } else {
        nodes.push(tok);
      }
    }
    last = m.index + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function SafeMarkdown({ content }: { content: string }) {
  const blocks: ReactNode[] = [];
  const lines = content.split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push(
        <pre
          key={`code-${blocks.length}`}
          style={{
            margin: '6px 0',
            padding: 10,
            borderRadius: 8,
            background: 'rgba(20,16,28,0.08)',
            overflowX: 'auto',
            fontFamily: 'var(--mono)',
            fontSize: 12,
          }}
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }
    if (/^[-*]\s+/.test(line.trim())) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(<li key={`li-${i}`}>{renderInline(lines[i].trim().replace(/^[-*]\s+/, ''), `li-${i}`)}</li>);
        i++;
      }
      blocks.push(<ul key={`ul-${blocks.length}`} style={{ margin: '4px 0', paddingLeft: 18 }}>{items}</ul>);
      continue;
    }
    if (/^\d+\.\s+/.test(line.trim())) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(<li key={`ol-${i}`}>{renderInline(lines[i].trim().replace(/^\d+\.\s+/, ''), `ol-${i}`)}</li>);
        i++;
      }
      blocks.push(<ol key={`ol-${blocks.length}`} style={{ margin: '4px 0', paddingLeft: 18 }}>{items}</ol>);
      continue;
    }
    const hm = line.match(/^(#{1,3})\s+(.*)$/);
    if (hm) {
      blocks.push(
        <div key={`h-${blocks.length}`} style={{ fontWeight: 700, margin: '8px 0 3px', fontSize: hm[1].length === 1 ? 15 : 13.5 }}>
          {renderInline(hm[2], `h-${i}`)}
        </div>,
      );
      i++;
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    blocks.push(
      <p key={`p-${blocks.length}`} style={{ margin: '4px 0', fontSize: 13, lineHeight: 1.48 }}>
        {renderInline(line, `p-${i}`)}
      </p>,
    );
    i++;
  }
  return <div>{blocks}</div>;
}

export function ChatPanel({
  repoPayload,
  conversations,
  activeConvId,
  messages,
  busy,
  runAction,
  setActiveConvId,
  setMessages,
  onRefresh,
}: {
  repoPayload: RepoPayload;
  conversations: ChatConversation[];
  activeConvId: string;
  messages: ChatMessage[];
  busy: string;
  runAction: RunActionFn;
  setActiveConvId: (id: string) => void;
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onRefresh: () => Promise<void>;
}) {
  const [question, setQuestion] = useState('');

  const openConversation = async (conversationId: string) => {
    setActiveConvId(conversationId);
    await runAction('conv', async () => {
      const data = await apiPost('intelligence/chat', { ...repoPayload, action: 'history', conversationId });
      setMessages(data.messages || []);
    });
  };

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <form
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!question.trim()) return;
          void runAction('ask', async () => {
            const res = await apiPost('intelligence/chat', {
              ...repoPayload, action: 'ask', question, conversationId: activeConvId || undefined,
            });
            setActiveConvId(res.conversationId);
            setMessages((prev) => [
              ...prev,
              { role: 'user', content: question },
              { role: 'assistant', content: res.content, commit_sha: res.commitSha },
            ]);
            setQuestion('');
            await onRefresh();
          });
        }}
      >
        <input
          className="app-input"
          style={{ flex: '1 1 280px' }}
          placeholder={`Ask about ${repoPayload.repo} (e.g. How does authentication work?)`}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" className="button primary small" disabled={!question.trim() || Boolean(busy)}>
          {busy === 'ask' ? 'Thinking…' : 'Ask'}
        </button>
        <button type="button" className="button outline small" onClick={() => { setActiveConvId(''); setMessages([]); }}>
          New Thread
        </button>
      </form>
      {conversations.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {conversations.slice(0, 6).map((c) => (
            <button key={c.id} type="button" className={`button small ${activeConvId === c.id ? 'dark' : 'outline'}`} onClick={() => void openConversation(c.id)}>
              {c.title.slice(0, 32)}
            </button>
          ))}
        </div>
      )}
      <div style={{ display: 'grid', gap: 8 }}>
        {messages.map((m, idx) => (
          <div key={m.id || idx} style={{ padding: 12, borderRadius: 10, background: m.role === 'user' ? 'rgba(120,120,140,0.12)' : 'rgba(120,120,140,0.06)' }}>
            <div className="app-stat-meta" style={{ marginBottom: 4 }}>
              {m.role === 'user' ? 'You' : `PRIX · ${m.commit_sha ? m.commit_sha.slice(0, 8) : ''}`}
            </div>
            {m.role === 'user' ? (
              <p style={{ margin: 0, fontSize: 13 }}>{m.content}</p>
            ) : (
              <SafeMarkdown content={m.content} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
