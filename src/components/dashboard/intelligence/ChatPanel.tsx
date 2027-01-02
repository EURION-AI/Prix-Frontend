'use client';

import { useState } from 'react';
import { SafeMarkdown } from '@/components/ui/SafeMarkdown';
import { apiPost, type ChatConversation, type ChatMessage, type RepoPayload, type RunActionFn } from './types';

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
      {conversations.length > 0 && (() => {
        const seen = new Map<string, number>();
        const deduped = conversations.slice(0, 12).filter((c) => {
          const norm = c.title.trim().toLowerCase().slice(0, 32);
          if (c.id !== activeConvId && seen.has(norm)) return false;
          seen.set(norm, (seen.get(norm) || 0) + 1);
          return true;
        }).slice(0, 6);
        return (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {deduped.map((c) => {
              const short = c.title.length > 32 ? `${c.title.slice(0, 31).trimEnd()}…` : c.title;
              return (
                <button
                  key={c.id}
                  type="button"
                  title={c.title}
                  className={`button small ${activeConvId === c.id ? 'dark' : 'outline'}`}
                  style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                  onClick={() => void openConversation(c.id)}
                >
                  {short}
                </button>
              );
            })}
          </div>
        );
      })()}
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
