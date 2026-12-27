export interface RepoChoice {
  id: number;
  full_name: string;
}

export interface AuditRow {
  id: string;
  commit_sha: string;
  scope: string;
  status: string;
  progress_step: string;
  findings_count: number;
  summary: Record<string, any>;
  diff_summary: Record<string, any>;
  created_at: string;
  completed_at?: string;
}

export interface FindingRow {
  id: string;
  finding_key: string;
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical';
  confidence: string;
  category: string;
  classification: 'confirmed' | 'hypothetical';
  file_path: string;
  start_line: number;
  end_line: number;
  title: string;
  evidence: string;
  impact: string;
  recommended_fix: string;
  verification_method: string;
  status: string;
  suppression_reason?: string;
  suppressed_until?: string;
  github_issue_url?: string;
}

export interface MemoryRow {
  id: string;
  category: string;
  ruleText: string;
  status: string;
  sourceKind: string;
  proposedByLogin: string;
  approvedByLogin?: string | null;
  expiresAt?: string | null;
  hitCount: number;
  history: Array<{ action: string; actorLogin: string; at: string }>;
}

export interface ChatConversation {
  id: string;
  title: string;
  commit_sha: string;
  updated_at: string;
}

export interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  commit_sha?: string;
}

export interface DocsProposal {
  id: string;
  kind: string;
  target_path: string;
  diff_summary: string;
  status: string;
  pr_url?: string | null;
  commit_sha: string;
  content_md: string;
  created_at: string;
}

export type AuditScope = 'full' | 'performance' | 'dependencies' | 'database' | 'architecture';
export type TabKey = 'audits' | 'findings' | 'memory' | 'chat' | 'docs' | 'index';

export interface RepoPayload {
  repo: string;
  repositoryId: number;
}

export type NoticeFn = (notice: { kind: 'ok' | 'warn'; text: string } | null) => void;
export type RunActionFn = (label: string, fn: () => Promise<void>) => Promise<void>;

export async function apiPost(endpoint: string, body: Record<string, unknown>, signal?: AbortSignal) {
  const res = await fetch(`/api/${endpoint}`, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json;
}
