'use client';

import { useCallback, useEffect, useState } from 'react';

interface OrgSummary {
  org_id: number;
  org_login: string;
  display_name: string;
  plan: string;
  seat_limit: number;
  monthly_grand_total: number;
  status: string;
  role: string;
}

interface OrgMember {
  github_id: number;
  username: string;
  role: string;
  status: string;
  joined_at: string;
}

interface OrgStandard {
  id: string;
  category: string;
  rule_text: string;
  priority_level: number;
  version: number;
  status: string;
}

interface OrgAnalytics {
  plan: string;
  activeSeats: number;
  seatLimit: number;
  sharedOperationsMonthly: number;
  activeStandards: number;
  recentPermissionEvents: Array<{ action: string; actor_login: string; created_at: string }>;
}

async function callTeams(body: Record<string, unknown>, signal?: AbortSignal) {
  const res = await fetch('/api/teams/orgs', {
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

export function TeamOrganizations({ initialInviteToken = '' }: { initialInviteToken?: string }) {
  const [orgs, setOrgs] = useState<OrgSummary[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<number>(0);
  const [tab, setTab] = useState<'members' | 'standards' | 'analytics'>('members');
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [myRole, setMyRole] = useState<string>('');
  const [standards, setStandards] = useState<OrgStandard[]>([]);
  const [analytics, setAnalytics] = useState<OrgAnalytics | null>(null);
  const [inviteToken, setInviteToken] = useState(initialInviteToken);
  const [newOrgName, setNewOrgName] = useState('');
  const [createdInvite, setCreatedInvite] = useState<{ githubLogin: string; role: string; token: string } | null>(null);
  const [copiedInvite, setCopiedInvite] = useState<'token' | 'link' | null>(null);
  const [inviteLogin, setInviteLogin] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'maintainer' | 'developer' | 'viewer' | 'billing_admin'>('developer');
  const [ruleText, setRuleText] = useState('');
  const [ruleCategory, setRuleCategory] = useState('convention');
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  useEffect(() => {
    if (initialInviteToken) setInviteToken(initialInviteToken);
  }, [initialInviteToken]);

  const activeOrg = orgs.find((o) => o.org_id === selectedOrgId) ?? orgs[0] ?? null;

  const loadOrgs = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await callTeams({ action: 'list' }, signal);
      setOrgs(Array.isArray(data.organizations) ? data.organizations : []);
    } catch (e: any) {
      if (!signal?.aborted) setNotice({ kind: 'warn', text: e?.message || 'Unable to load organizations.' });
    }
  }, []);

  const loadOrgTab = useCallback(async (signal?: AbortSignal) => {
    if (!activeOrg) return;
    try {
      if (tab === 'members') {
        const data = await callTeams({ action: 'members', orgId: activeOrg.org_id }, signal);
        setMembers(Array.isArray(data.members) ? data.members : []);
        setMyRole(data.myRole || activeOrg.role);
      } else if (tab === 'standards') {
        const data = await callTeams({ action: 'list-standards', orgId: activeOrg.org_id }, signal);
        setStandards(Array.isArray(data.standards) ? data.standards : []);
      } else if (tab === 'analytics') {
        const data = await callTeams({ action: 'analytics', orgId: activeOrg.org_id }, signal);
        setAnalytics(data.analytics || null);
      }
    } catch (e: any) {
      if (!signal?.aborted) setNotice({ kind: 'warn', text: e?.message || 'Unable to load organization details.' });
    }
  }, [activeOrg, tab]);

  useEffect(() => {
    const controller = new AbortController();
    void loadOrgs(controller.signal);
    return () => controller.abort();
  }, [loadOrgs]);

  useEffect(() => {
    const controller = new AbortController();
    void loadOrgTab(controller.signal);
    return () => controller.abort();
  }, [loadOrgTab]);

  const runAction = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setNotice(null);
    try { await fn(); }
    catch (e: any) { setNotice({ kind: 'warn', text: e?.message || 'Organization action failed.' }); }
    finally { setBusy(''); }
  };

  return (
    <section aria-label="Team Organizations" className="app-card" style={{ marginBottom: 24, overflowWrap: 'anywhere' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20 }}>Team Organizations</h2>
          <p className="app-stat-meta" style={{ margin: '2px 0 0' }}>
            Role-based organization access, shared coding standards, seat enforcement, and permission audit history.
          </p>
        </div>
        {orgs.length > 0 && (
          <select
            aria-label="Select organization"
            className="app-select"
            style={{ width: 'auto' }}
            value={activeOrg?.org_id ?? 0}
            onChange={(e) => setSelectedOrgId(Number(e.target.value))}
          >
            {orgs.map((o) => <option key={o.org_id} value={o.org_id}>{o.display_name} ({o.role})</option>)}
          </select>
        )}
      </div>

      {notice && (
        <div role={notice.kind === 'warn' ? 'alert' : 'status'} className={`app-banner ${notice.kind === 'warn' ? 'app-banner-warn' : 'app-banner-ok'}`} style={{ marginBottom: 10 }}>
          <span>{notice.text}</span>
          <button type="button" className="button outline small" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
        <form
          style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flex: '1 1 280px' }}
          onSubmit={(e) => {
            e.preventDefault();
            void runAction('create', async () => {
              const res = await callTeams({ action: 'create', displayName: newOrgName.trim() });
              setNewOrgName('');
              await loadOrgs();
              if (res?.organization?.org_id) {
                setSelectedOrgId(Number(res.organization.org_id));
              }
              setTab('members');
              setNotice({ kind: 'ok', text: `Created organization "${res.organization?.display_name || 'Organization'}".` });
            });
          }}
        >
          <input
            className="app-input"
            style={{ flex: '1 1 180px', maxWidth: 260 }}
            placeholder="New organization name…"
            aria-label="New organization name"
            value={newOrgName}
            onChange={(e) => setNewOrgName(e.target.value)}
          />
          <button type="submit" className="button primary small" disabled={newOrgName.trim().length < 2 || Boolean(busy)}>
            {busy === 'create' ? 'Creating…' : 'Create Organization'}
          </button>
        </form>

        <form
          style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
          onSubmit={(e) => {
            e.preventDefault();
            void runAction('accept', async () => {
              await callTeams({ action: 'accept-invite', token: inviteToken.trim() });
              setInviteToken('');
              await loadOrgs();
              setNotice({ kind: 'ok', text: 'Invitation accepted.' });
            });
          }}
        >
          <input className="app-input" style={{ maxWidth: 240 }} placeholder="Paste organization invite token…" value={inviteToken} onChange={(e) => setInviteToken(e.target.value)} />
          <button type="submit" className="button outline small" disabled={inviteToken.trim().length < 16 || Boolean(busy)}>
            {busy === 'accept' ? 'Joining…' : 'Accept Invite'}
          </button>
        </form>
      </div>

      {!activeOrg ? (
        <p className="app-stat-meta">No active organization memberships yet. Create an organization above (Team plan) or paste an invite token from an admin.</p>
      ) : (
        <>
          <div role="tablist" aria-label="Organization sections" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            {(['members', 'standards', 'analytics'] as const).map((key) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} className={`button small ${tab === key ? 'primary' : 'outline'}`} onClick={() => setTab(key)}>
                {key === 'members' ? 'Members' : key === 'standards' ? 'Standards' : 'Analytics'}
              </button>
            ))}
          </div>

          {tab === 'members' && (
            <div style={{ display: 'grid', gap: 10 }}>
              {['owner', 'admin'].includes(myRole || activeOrg.role) && (
                <form
                  style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runAction('invite', async () => {
                      const res = await callTeams({ action: 'invite', orgId: activeOrg.org_id, githubLogin: inviteLogin.trim(), role: inviteRole });
                      setInviteLogin('');
                      if (typeof res.inviteToken === 'string' && res.inviteToken.length > 0) {
                        setCreatedInvite({ githubLogin: res.githubLogin, role: res.role, token: res.inviteToken });
                        setCopiedInvite(null);
                      }
                      setNotice({ kind: 'ok', text: `Invitation created for @${res.githubLogin} (${res.role}). Share the invite link below — it is shown only once.` });
                    });
                  }}
                >
                  <input className="app-input" style={{ maxWidth: 200 }} placeholder="GitHub username…" value={inviteLogin} onChange={(e) => setInviteLogin(e.target.value)} />
                  <select className="app-select" style={{ width: 'auto' }} value={inviteRole} onChange={(e) => setInviteRole(e.target.value as any)}>
                    <option value="developer">Developer</option>
                    <option value="maintainer">Maintainer</option>
                    <option value="admin">Admin</option>
                    <option value="viewer">Viewer</option>
                    <option value="billing_admin">Billing Admin</option>
                  </select>
                  <button type="submit" className="button primary small" disabled={!inviteLogin.trim() || Boolean(busy)}>Invite Member</button>
                </form>
              )}
              {createdInvite && (
                <div className="app-invite-box" role="status">
                  <div style={{ flex: '1 1 240px' }}>
                    <strong>One-time invite for @{createdInvite.githubLogin} ({createdInvite.role})</strong>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--soft)', marginTop: 2, wordBreak: 'break-all' }}>
                      {createdInvite.token}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="button outline small"
                      onClick={() => {
                        void navigator.clipboard?.writeText(createdInvite.token).then(() => setCopiedInvite('token')).catch(() => {});
                      }}
                    >
                      {copiedInvite === 'token' ? 'Token copied' : 'Copy token'}
                    </button>
                    <button
                      type="button"
                      className="button primary small"
                      onClick={() => {
                        const url = `${window.location.origin}/dashboard?tab=team&invite=${encodeURIComponent(createdInvite.token)}`;
                        void navigator.clipboard?.writeText(url).then(() => setCopiedInvite('link')).catch(() => {});
                      }}
                    >
                      {copiedInvite === 'link' ? 'Link copied' : 'Copy invite link'}
                    </button>
                    <button type="button" className="button outline small" onClick={() => setCreatedInvite(null)}>
                      Hide
                    </button>
                  </div>
                </div>
              )}
              {members.map((m) => (
                <div key={m.github_id} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: 8, border: '1px solid #8883', borderRadius: 8 }}>
                  <div><strong>@{m.username}</strong> · <span className="app-badge">{m.role}</span></div>
                  {['owner', 'admin'].includes(myRole || activeOrg.role) && m.role !== 'owner' && (
                    <button
                      type="button"
                      className="button outline small"
                      disabled={Boolean(busy)}
                      onClick={() => void runAction('rm-' + m.github_id, async () => {
                        if (!window.confirm(`Remove @${m.username} from ${activeOrg.display_name}?`)) return;
                        await callTeams({ action: 'remove-member', orgId: activeOrg.org_id, targetGithubId: m.github_id });
                        await loadOrgTab();
                      })}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'standards' && (
            <div style={{ display: 'grid', gap: 10 }}>
              <form
                style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
                onSubmit={(e) => {
                  e.preventDefault();
                  void runAction('std', async () => {
                    await callTeams({ action: 'add-standard', orgId: activeOrg.org_id, category: ruleCategory, ruleText: ruleText.trim() });
                    setRuleText('');
                    await loadOrgTab();
                  });
                }}
              >
                <select className="app-select" style={{ width: 'auto' }} value={ruleCategory} onChange={(e) => setRuleCategory(e.target.value)}>
                  <option value="convention">Convention</option>
                  <option value="architecture">Architecture</option>
                  <option value="security">Security</option>
                  <option value="testing">Testing</option>
                </select>
                <input className="app-input" style={{ flex: '1 1 220px' }} placeholder="Add organization standard…" value={ruleText} onChange={(e) => setRuleText(e.target.value)} />
                <button type="submit" className="button primary small" disabled={!ruleText.trim() || Boolean(busy)}>Add Standard</button>
              </form>
              {standards.length === 0 ? (
                <p className="app-stat-meta">No organization standards yet.</p>
              ) : (
                standards.map((s) => (
                  <div key={s.id} style={{ padding: 8, border: '1px solid #8883', borderRadius: 8 }}>
                    <span className="app-badge">{s.category}</span> <span>{s.rule_text}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'analytics' && (
            <div>
              {!analytics ? (
                <p className="app-stat-meta">No analytics available.</p>
              ) : (
                <div className="app-stat-meta">
                  Plan: <strong>{analytics.plan}</strong> · Seats: <strong>{analytics.activeSeats}/{analytics.seatLimit}</strong> · Shared ops (mo): <strong>{analytics.sharedOperationsMonthly}</strong> · Active standards: <strong>{analytics.activeStandards}</strong>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
