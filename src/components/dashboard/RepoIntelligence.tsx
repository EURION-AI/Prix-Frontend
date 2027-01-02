'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuditsListPanel, FindingsPanel } from './intelligence/AuditPanel';
import { ChatPanel } from './intelligence/ChatPanel';
import { DocsPanel } from './intelligence/DocsPanel';
import { IndexPanel } from './intelligence/IndexPanel';
import { MemoryPanel } from './intelligence/MemoryPanel';
import {
  apiPost,
  type AuditRow,
  type AuditScope,
  type ChatConversation,
  type ChatMessage,
  type DocsProposal,
  type FindingRow,
  type MemoryRow,
  type RepoChoice,
  type TabKey,
} from './intelligence/types';

export function RepoIntelligence({ repos }: { repos: RepoChoice[] }) {
  const [selectedRepoId, setSelectedRepoId] = useState<number>(() => repos[0]?.id ?? 0);
  const activeRepo = useMemo(
    () => repos.find((r) => r.id === selectedRepoId) ?? repos[0] ?? null,
    [repos, selectedRepoId],
  );
  const [tab, setTab] = useState<TabKey>('audits');
  const [tabLoading, setTabLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<string>('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  const [indexInfo, setIndexInfo] = useState<any>(null);
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [schedule, setSchedule] = useState<any>(null);
  const [activeAuditId, setActiveAuditId] = useState<string>('');
  const activeAuditIdRef = useRef<string>('');
  activeAuditIdRef.current = activeAuditId;
  const loadSeqRef = useRef<number>(0);
  const [findings, setFindings] = useState<FindingRow[]>([]);

  const [schedFreq, setSchedFreq] = useState<'daily' | 'weekly' | 'biweekly' | 'paused'>('weekly');
  const [schedScope, setSchedScope] = useState<AuditScope>('full');
  const [schedBudget, setSchedBudget] = useState<string>('0.25');

  const [memories, setMemories] = useState<MemoryRow[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [docsProposals, setDocsProposals] = useState<DocsProposal[]>([]);
  const [previewDoc, setPreviewDoc] = useState<DocsProposal | null>(null);

  const loadTabData = useCallback(async (signal?: AbortSignal) => {
    if (!activeRepo) return;
    const seq = ++loadSeqRef.current;
    const isStale = () => Boolean(signal?.aborted) || seq !== loadSeqRef.current;
    setTabLoading(true);
    setNotice(null);
    const payload = { repo: activeRepo.full_name, repositoryId: activeRepo.id };
    try {
      if (tab === 'audits' || tab === 'findings') {
        const data = await apiPost('intelligence/audits', { ...payload, action: 'list' }, signal);
        if (isStale()) return;
        setAudits(data.audits || []);
        setSchedule(data.schedule || null);
        if (data.schedule) {
          setSchedFreq(data.schedule.frequency || 'weekly');
          setSchedScope(data.schedule.scope || 'full');
          setSchedBudget(String(data.schedule.max_cost_usd ?? 0.25));
        }
        const preferredId = activeAuditIdRef.current;
        const firstId =
          preferredId && data.audits?.some((a: AuditRow) => a.id === preferredId)
            ? preferredId
            : data.audits?.[0]?.id || '';
        if (firstId) {
          if (firstId !== preferredId) setActiveAuditId(firstId);
          const detail = await apiPost('intelligence/audits', { ...payload, action: 'get', auditId: firstId }, signal);
          if (isStale()) return;
          setFindings(detail.findings || []);
        } else {
          if (preferredId) setActiveAuditId('');
          setFindings([]);
        }
      } else if (tab === 'memory') {
        const data = await apiPost('intelligence/memory', { ...payload, action: 'list' }, signal);
        if (isStale()) return;
        setMemories(data.memories || []);
      } else if (tab === 'chat') {
        const data = await apiPost('intelligence/chat', { ...payload, action: 'list-conversations' }, signal);
        if (isStale()) return;
        setConversations(data.conversations || []);
      } else if (tab === 'docs') {
        const data = await apiPost('intelligence/docs', { ...payload, action: 'list' }, signal);
        if (isStale()) return;
        setDocsProposals(data.proposals || []);
      } else if (tab === 'index') {
        const data = await apiPost('intelligence/index', { ...payload, action: 'status' }, signal);
        if (isStale()) return;
        setIndexInfo(data);
      }
    } catch (e: any) {
      if (!isStale()) setNotice({ kind: 'warn', text: e?.message || 'Unable to load repository intelligence.' });
    } finally {
      if (!isStale()) setTabLoading(false);
    }
  }, [activeRepo, tab]);

  useEffect(() => {
    const controller = new AbortController();
    void loadTabData(controller.signal);
    return () => controller.abort();
  }, [loadTabData]);

  if (!activeRepo) {
    return null;
  }

  const runAction = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setNotice(null);
    try {
      await fn();
    } catch (e: any) {
      setNotice({ kind: 'warn', text: e?.message || 'Action failed. Please retry.' });
    } finally {
      setBusy('');
    }
  };

  const repoPayload = { repo: activeRepo.full_name, repositoryId: activeRepo.id };

  return (
    <section aria-label="Repository Intelligence" className="app-card" style={{ marginBottom: 24, overflowWrap: 'anywhere' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20 }}>Repository Intelligence</h2>
          <p className="app-stat-meta" style={{ margin: '2px 0 0' }}>
            Health audits, persistent memory, scoped repo chat, docs previews, and incremental indexing.
          </p>
        </div>
        <select
          aria-label="Select repository for intelligence"
          className="app-select"
          style={{ width: 'auto' }}
          value={activeRepo.id}
          onChange={(e) => {
            loadSeqRef.current++;
            setSelectedRepoId(Number(e.target.value));
            setTabLoading(true);
            setIndexInfo(null);
            setAudits([]);
            setSchedule(null);
            setFindings([]);
            setMemories([]);
            setConversations([]);
            setDocsProposals([]);
            setActiveAuditId('');
            setActiveConvId('');
            setMessages([]);
            setPreviewDoc(null);
            setNotice(null);
          }}
        >
          {repos.map((r) => (
            <option key={r.id} value={r.id}>{r.full_name}</option>
          ))}
        </select>
      </div>

      <div role="tablist" aria-label="Intelligence sections" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {([
          ['audits', 'Health & Audits'],
          ['findings', `Findings (${findings.length})`],
          ['memory', 'Memory'],
          ['chat', 'Repo Chat'],
          ['docs', 'Docs'],
          ['index', 'Index & Schedules'],
        ] as Array<[TabKey, string]>).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`button small ${tab === key ? 'primary' : 'outline'}`}
            onClick={() => {
              if (key !== tab) {
                setTabLoading(true);
                setTab(key);
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div role={notice.kind === 'warn' ? 'alert' : 'status'} className={`app-banner ${notice.kind === 'warn' ? 'app-banner-warn' : 'app-banner-ok'}`} style={{ marginBottom: 12 }}>
          <span>{notice.text}</span>
          <button type="button" className="button outline small" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}

      {tab === 'audits' && (
        <AuditsListPanel
          repoPayload={repoPayload}
          repoFullName={activeRepo.full_name}
          audits={audits}
          busy={busy}
          runAction={runAction}
          setNotice={setNotice}
          onSelectAudit={(id) => { setActiveAuditId(id); if (id) setTab('findings'); }}
          onRefresh={() => loadTabData()}
        />
      )}

      {tab === 'findings' && (
        <FindingsPanel
          repoPayload={repoPayload}
          findings={findings}
          busy={busy}
          runAction={runAction}
          setNotice={setNotice}
          onRefresh={() => loadTabData()}
        />
      )}

      {tab === 'memory' && (
        <MemoryPanel
          repoPayload={repoPayload}
          memories={memories}
          loading={tabLoading}
          busy={busy}
          runAction={runAction}
          setNotice={setNotice}
          onRefresh={() => loadTabData()}
        />
      )}

      {tab === 'chat' && (
        <ChatPanel
          repoPayload={repoPayload}
          conversations={conversations}
          activeConvId={activeConvId}
          messages={messages}
          busy={busy}
          runAction={runAction}
          setActiveConvId={setActiveConvId}
          setMessages={setMessages}
          onRefresh={() => loadTabData()}
        />
      )}

      {tab === 'docs' && (
        <DocsPanel
          repoPayload={repoPayload}
          docsProposals={docsProposals}
          previewDoc={previewDoc}
          busy={busy}
          runAction={runAction}
          setPreviewDoc={setPreviewDoc}
          setNotice={setNotice}
          onRefresh={() => loadTabData()}
        />
      )}

      {tab === 'index' && (
        <IndexPanel
          repoPayload={repoPayload}
          indexInfo={indexInfo}
          schedule={schedule}
          loading={tabLoading}
          schedFreq={schedFreq}
          schedScope={schedScope}
          schedBudget={schedBudget}
          busy={busy}
          setSchedFreq={setSchedFreq}
          setSchedScope={setSchedScope}
          setSchedBudget={setSchedBudget}
          runAction={runAction}
          setNotice={setNotice}
          onRefresh={() => loadTabData()}
        />
      )}
    </section>
  );
}
