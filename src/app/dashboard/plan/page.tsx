'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { CommandChip } from '@/components/dashboard/CommandChip';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  PLAN_META,
  PRICING,
  fetchDetectedRegion,
  getUserRegion,
  type PaidPlan,
  type PlanTier,
  type Region,
} from '@/lib/pricing';
import {
  COMMAND_CATEGORIES,
  COMMAND_GUIDE,
  PLAN_FEATURE_GUIDE,
  TIER_LABELS,
  TIER_ORDER,
  TIER_SPECS,
  isTierIncluded,
} from '@/lib/plan-guide';
import styles from './plan.module.css';

type TierFilter = 'my_plan' | 'locked' | 'all' | PlanTier;
type ViewMode = 'all' | 'features' | 'commands';

interface LiveEntitlements {
  capabilities?: {
    privateRepos?: boolean;
    maxConcurrentJobs?: number;
    retentionDays?: number;
    maxSelectedRepos?: number | null;
    features?: Record<string, boolean>;
  };
}

function getUpgradeHref(activePlan: PlanTier, requiredPlan: PlanTier): string {
  const target: PaidPlan = requiredPlan === 'free' ? 'pro' : requiredPlan;
  if (activePlan === 'starter' && target === 'pro') return '/checkout?plan=pro&upgrade=true';
  return `/checkout?plan=${target}`;
}

export default function PlanGuidePage() {
  const router = useRouter();
  const { user, loading, refresh } = useAuth();
  const [region, setRegion] = useState<Region>('US');
  const [entitlements, setEntitlements] = useState<LiveEntitlements | null>(null);
  const [tierFilter, setTierFilter] = useState<TierFilter>('my_plan');
  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    setRegion(getUserRegion());
    fetchDetectedRegion().then((detected) => {
      if (active) setRegion(detected);
    });
    if (!loading && !user) {
      refresh(true).then((curr) => {
        if (!curr && active) router.replace('/login?next=%2Fdashboard%2Fplan');
      });
    }
    return () => {
      active = false;
    };
  }, [loading, user, refresh, router]);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    fetch('/api/entitlements', { credentials: 'include', signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: LiveEntitlements | null) => {
        if (!controller.signal.aborted && json) setEntitlements(json);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [user]);

  const activePlan: PlanTier = user?.plan || 'free';
  const activeMeta = PLAN_META[activePlan] || PLAN_META.free;
  const activeSpec = TIER_SPECS.find((s) => s.tier === activePlan) || TIER_SPECS[0];
  const liveFeatures = entitlements?.capabilities?.features;

  const isFeatureUnlocked = (key: string, minPlan: PlanTier) => {
    if (liveFeatures && key in liveFeatures) return liveFeatures[key] === true;
    return isTierIncluded(activePlan, minPlan);
  };

  const query = search.trim().toLowerCase();

  const matchesFilter = (minPlan: PlanTier, unlocked: boolean): boolean => {
    if (tierFilter === 'my_plan') return unlocked;
    if (tierFilter === 'locked') return !unlocked;
    if (tierFilter === 'all') return true;
    return minPlan === tierFilter;
  };

  const unlockedFeaturesCount = useMemo(
    () => PLAN_FEATURE_GUIDE.filter((f) => isFeatureUnlocked(f.key, f.minPlan)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activePlan, liveFeatures],
  );

  const unlockedCommandsCount = useMemo(
    () => COMMAND_GUIDE.filter((c) => isTierIncluded(activePlan, c.minPlan)).length,
    [activePlan],
  );

  const filteredFeatures = useMemo(() => {
    return PLAN_FEATURE_GUIDE.filter((f) => {
      const unlocked = isFeatureUnlocked(f.key, f.minPlan);
      if (!matchesFilter(f.minPlan, unlocked)) return false;
      if (!query) return true;
      return `${f.label} ${f.summary} ${f.category} ${f.where} ${TIER_LABELS[f.minPlan]}`
        .toLowerCase()
        .includes(query);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePlan, liveFeatures, tierFilter, query]);

  const filteredCommands = useMemo(() => {
    return COMMAND_GUIDE.filter((c) => {
      const unlocked = isTierIncluded(activePlan, c.minPlan);
      if (!matchesFilter(c.minPlan, unlocked)) return false;
      if (!query) return true;
      return `${c.command} ${c.syntax} ${c.summary} ${c.category} ${c.where} ${c.flags || ''} ${TIER_LABELS[c.minPlan]}`
        .toLowerCase()
        .includes(query);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePlan, tierFilter, query]);

  const nextTier = TIER_ORDER[TIER_ORDER.indexOf(activePlan) + 1] as PaidPlan | undefined;
  const concurrentJobs = entitlements?.capabilities?.maxConcurrentJobs ?? activeSpec.concurrency.split(' ')[0];
  const retentionDays = entitlements?.capabilities?.retentionDays;
  const repoSummary =
    entitlements?.capabilities?.privateRepos ?? isTierIncluded(activePlan, 'pro')
      ? 'Public & private'
      : activePlan === 'free'
        ? 'Up to 5 public'
        : 'Unlimited public';

  const filterPills: Array<{ id: TierFilter; label: string }> = [
    { id: 'my_plan', label: `Included in ${TIER_LABELS[activePlan]}` },
    { id: 'locked', label: 'Higher tiers' },
    { id: 'all', label: 'All tiers' },
    { id: 'free', label: 'Free' },
    { id: 'starter', label: 'Starter' },
    { id: 'pro', label: 'Pro' },
    { id: 'pro_plus', label: 'Pro+' },
    { id: 'team', label: 'Team' },
  ];

  const groupedCommands = useMemo(() => {
    const map = new Map<string, typeof filteredCommands>();
    for (const cat of COMMAND_CATEGORIES) {
      const items = filteredCommands.filter((c) => c.category === cat);
      if (items.length > 0) map.set(cat, items);
    }
    return Array.from(map.entries());
  }, [filteredCommands]);

  if (!user && loading) {
    return (
      <AppShell>
        <div className={`wrap ${styles.page}`}>
          <p className={styles.heroSub}>Loading your plan guide…</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className={`wrap ${styles.page}`}>
        <header className={styles.header}>
          <div>
            <p className={styles.account}>
              <svg className="icon brand" aria-hidden="true"><use href="#github" /></svg>
              @{user?.username || 'account'}
            </p>
            <h1 className={styles.title}>
              Your <em>plan</em>
            </h1>
          </div>

          <div className={styles.navWrap}>
            <nav className={`app-subnav ${styles.subnav}`} aria-label="Dashboard sections">
              <Link href="/dashboard">Workspace</Link>
              <Link href="/dashboard/plan" aria-current="page">Plan Guide</Link>
              <Link href="/dashboard/profile">Profile</Link>
              <Link href="/dashboard/settings/billing">Billing</Link>
              <Link href="/affiliate">Affiliate</Link>
            </nav>
          </div>
        </header>

        <section className={styles.heroCard} aria-label="Active plan summary">
          <div>
            <div className={styles.heroHead}>
              <h2>{activeMeta.name} plan</h2>
              <span className={styles.activeBadge}>Active</span>
            </div>
            <p className={styles.heroSub}>
              {activeSpec.allowance}. Everything unlocked on {activeMeta.name} is filtered below by default —
              switch to <strong>Higher tiers</strong> or any plan pill to see what unlocks next.
            </p>
            <div className={styles.heroActions}>
              {nextTier ? (
                <Link className="button primary small" href={getUpgradeHref(activePlan, nextTier)}>
                  Upgrade to {TIER_LABELS[nextTier]} · {PRICING[region][nextTier].display}/mo
                </Link>
              ) : (
                <span className={styles.metaTag}>Top tier unlocked</span>
              )}
              <Link className="button outline small" href="/dashboard/settings/billing">
                Manage billing
              </Link>
              <Link className="button outline small" href="/dashboard">
                Back to workspace
              </Link>
            </div>
          </div>

          <dl className={styles.statGrid}>
            <div className={styles.statBox}>
              <dt>Features unlocked</dt>
              <dd>{unlockedFeaturesCount} / {PLAN_FEATURE_GUIDE.length}</dd>
            </div>
            <div className={styles.statBox}>
              <dt>Commands unlocked</dt>
              <dd>{unlockedCommandsCount} / {COMMAND_GUIDE.length}</dd>
            </div>
            <div className={styles.statBox}>
              <dt>Repositories</dt>
              <dd>{repoSummary}</dd>
            </div>
            <div className={styles.statBox}>
              <dt>Speed & retention</dt>
              <dd>{concurrentJobs} jobs · {retentionDays ? `${retentionDays}d` : activeSpec.retention.split('-')[0] + 'd'}</dd>
            </div>
          </dl>
        </section>

        <div className={styles.toolbar} role="region" aria-label="Filter features and commands">
          <div className={styles.filterRow}>
            <div className={styles.pills} role="group" aria-label="Filter by plan availability">
              {filterPills.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`${styles.pill} ${tierFilter === p.id ? styles.pillActive : ''}`}
                  aria-pressed={tierFilter === p.id}
                  onClick={() => setTierFilter(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className={styles.controlsRight}>
              <div className={styles.segmented} role="group" aria-label="Content type">
                {([
                  ['all', 'All'],
                  ['features', 'Features'],
                  ['commands', 'Commands'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={viewMode === id}
                    onClick={() => setViewMode(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input
                type="search"
                className={styles.searchInput}
                placeholder="Search command or feature…"
                aria-label="Search features and commands"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {(viewMode === 'all' || viewMode === 'features') && (
          <section className={styles.section} aria-labelledby="plan-features-heading">
            <div className={styles.sectionHead}>
              <h3 id="plan-features-heading">Platform features</h3>
              <span className={styles.sectionMeta}>{filteredFeatures.length} shown</span>
            </div>

            {filteredFeatures.length === 0 ? (
              <div className={styles.emptyState}>
                No features match this filter. Try <strong>All tiers</strong> or clear your search.
              </div>
            ) : (
              <div className={styles.featureGrid}>
                {filteredFeatures.map((feat) => {
                  const unlocked = isFeatureUnlocked(feat.key, feat.minPlan);
                  return (
                    <article
                      key={feat.key}
                      className={`${styles.card} ${unlocked ? '' : styles.cardLocked}`}
                    >
                      <div className={styles.cardTop}>
                        <strong className={styles.cardTitle}>{feat.label}</strong>
                        <span
                          className={`${styles.tierPill} ${unlocked ? styles.tierUnlocked : styles.tierLocked}`}
                        >
                          {unlocked ? `✓ ${TIER_LABELS[feat.minPlan]}` : TIER_LABELS[feat.minPlan]}
                        </span>
                      </div>
                      <p className={styles.cardDesc}>{feat.summary}</p>
                      <div className={styles.cardFoot}>
                        <span className={styles.metaTag}>{feat.where}</span>
                        {!unlocked && (
                          <Link
                            className={styles.upgradeLink}
                            href={getUpgradeHref(activePlan, feat.minPlan)}
                          >
                            Unlock in {TIER_LABELS[feat.minPlan]} →
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {(viewMode === 'all' || viewMode === 'commands') && (
          <section className={styles.section} aria-labelledby="plan-commands-heading">
            <div className={styles.sectionHead}>
              <h3 id="plan-commands-heading">GitHub commands</h3>
              <span className={styles.sectionMeta}>
                {filteredCommands.length} shown · also supports <code>/prix</code>
              </span>
            </div>

            {groupedCommands.length === 0 ? (
              <div className={styles.emptyState}>
                No commands match this filter. Try <strong>All tiers</strong> or clear your search.
              </div>
            ) : (
              groupedCommands.map(([category, items]) => (
                <div key={category}>
                  <div className={styles.subGroupLabel}>{category}</div>
                  <div className={styles.commandGrid}>
                    {items.map((cmd) => {
                      const unlocked = isTierIncluded(activePlan, cmd.minPlan);
                      return (
                        <article
                          key={cmd.command}
                          className={`${styles.card} ${unlocked ? '' : styles.cardLocked}`}
                        >
                          <div className={styles.cardTop}>
                            <CommandChip command={cmd.syntax} />
                            <span
                              className={`${styles.tierPill} ${unlocked ? styles.tierUnlocked : styles.tierLocked}`}
                            >
                              {unlocked ? `✓ ${TIER_LABELS[cmd.minPlan]}` : TIER_LABELS[cmd.minPlan]}
                            </span>
                          </div>
                          <p className={styles.cardDesc}>{cmd.summary}</p>
                          {cmd.flags && <span className={styles.flagsNote}>Flags: {cmd.flags}</span>}
                          <div className={styles.cardFoot}>
                            <span className={styles.metaTag}>{cmd.where}</span>
                            {!unlocked && (
                              <Link
                                className={styles.upgradeLink}
                                href={getUpgradeHref(activePlan, cmd.minPlan)}
                              >
                                Unlock in {TIER_LABELS[cmd.minPlan]} →
                              </Link>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        <section className={styles.compareCard} aria-labelledby="tier-compare-heading">
          <div className={styles.sectionHead}>
            <h3 id="tier-compare-heading">Plan tiers at a glance</h3>
            <span className={styles.sectionMeta}>Region: {region}</span>
          </div>
          <table className={styles.compareTable}>
            <thead>
              <tr>
                <th>Plan</th>
                <th>Monthly price</th>
                <th>Allowance</th>
                <th>Repositories</th>
                <th>Key unlock</th>
              </tr>
            </thead>
            <tbody>
              {TIER_SPECS.map((spec) => {
                const isCurrent = spec.tier === activePlan;
                const price = spec.tier === 'free' ? 'Free' : `${PRICING[region][spec.tier].display}/mo`;
                return (
                  <tr key={spec.tier} className={isCurrent ? styles.currentRow : undefined}>
                    <td>
                      <strong>{spec.name}</strong>
                      {isCurrent && (
                        <>
                          {' '}
                          <span className={`${styles.tierPill} ${styles.tierUnlocked}`}>Current</span>
                        </>
                      )}
                    </td>
                    <td>{price}</td>
                    <td>{spec.allowance}</td>
                    <td>{spec.repos}</td>
                    <td>{spec.highlight}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </AppShell>
  );
}
