import type { PlanTier } from '@/lib/pricing';

export const TIER_ORDER: readonly PlanTier[] = ['free', 'starter', 'pro', 'pro_plus', 'team'];

export const TIER_LABELS: Record<PlanTier, string> = {
  free: 'Free',
  starter: 'Starter',
  pro: 'Pro',
  pro_plus: 'Pro+',
  team: 'Team',
};

export interface TierSpec {
  tier: PlanTier;
  name: string;
  allowance: string;
  repos: string;
  concurrency: string;
  retention: string;
  highlight: string;
}

export const TIER_SPECS: readonly TierSpec[] = [
  {
    tier: 'free',
    name: 'Free',
    allowance: '15 reviews/mo (5/day) · 3 fixes · 3 plans',
    repos: 'Up to 5 public repos',
    concurrency: '1 concurrent job',
    retention: '14-day retention',
    highlight: 'Core PR reviews, planning, docs & repo Q&A',
  },
  {
    tier: 'starter',
    name: 'Starter',
    allowance: '400 combined/mo · 50 plans/mo',
    repos: 'Unlimited public repos',
    concurrency: '2 concurrent jobs',
    retention: '30-day retention',
    highlight: 'Adds repo health audits & high daily volume',
  },
  {
    tier: 'pro',
    name: 'Pro',
    allowance: '1,000 operations/mo',
    repos: 'Unlimited public & private repos',
    concurrency: '3 concurrent jobs',
    retention: '30-day retention',
    highlight: 'Private repos, CI repair, verify, memory & self-heal',
  },
  {
    tier: 'pro_plus',
    name: 'Pro+',
    allowance: '1,500 operations/mo',
    repos: 'Unlimited public & private repos',
    concurrency: '4 concurrent jobs',
    retention: '60-day retention',
    highlight: 'Adds scheduled audits, DB-aware reviews & implement',
  },
  {
    tier: 'team',
    name: 'Team',
    allowance: '3,000 operations/mo',
    repos: 'Unlimited public & private repos',
    concurrency: '6 concurrent jobs',
    retention: '90-day retention',
    highlight: 'Organizations, team standards & shared analytics',
  },
];

export type FeatureCategory = 'Review & Ship' | 'CI & Quality' | 'Intelligence' | 'Connected & Autonomous' | 'Teams';

export interface PlanFeatureItem {
  key: string;
  label: string;
  summary: string;
  category: FeatureCategory;
  minPlan: PlanTier;
  where: string;
}

export const PLAN_FEATURE_GUIDE: readonly PlanFeatureItem[] = [
  {
    key: 'ai_review',
    label: 'AI PR Review',
    summary: 'Automatic diff reviews with inline line-level findings and false-positive filtering.',
    category: 'Review & Ship',
    minPlan: 'free',
    where: 'PR',
  },
  {
    key: 'ai_fix',
    label: 'AI Autofix PRs',
    summary: 'Generates syntax-checked patch PRs from PRIX findings without overwriting your branch.',
    category: 'Review & Ship',
    minPlan: 'free',
    where: 'PR',
  },
  {
    key: 'issue_plan',
    label: 'Issue Planning',
    summary: 'Breaks GitHub issues into phased implementation plans with affected files and risks.',
    category: 'Review & Ship',
    minPlan: 'free',
    where: 'Issue',
  },
  {
    key: 'merge_resolution',
    label: 'Merge Resolution',
    summary: 'Resolves branch conflicts cleanly via a separate helper PR with duplicate-export guards.',
    category: 'Review & Ship',
    minPlan: 'free',
    where: 'PR',
  },
  {
    key: 'test_generation',
    label: 'Test Generation',
    summary: 'Drafts unit, integration, edge-case, or coverage tests tailored to changed code.',
    category: 'CI & Quality',
    minPlan: 'free',
    where: 'PR',
  },
  {
    key: 'ci_analysis',
    label: 'CI Diagnosis',
    summary: 'Inspects GitHub Actions failures and surfaces confirmed errors without exposing raw logs.',
    category: 'CI & Quality',
    minPlan: 'free',
    where: 'PR',
  },
  {
    key: 'pr_walkthrough',
    label: 'PR Walkthrough',
    summary: 'Posts a compact file-by-file summary so reviewers grasp change scope immediately.',
    category: 'Review & Ship',
    minPlan: 'free',
    where: 'PR',
  },
  {
    key: 'repo_index',
    label: 'Repository Indexing',
    summary: 'Indexes modules, exports, imports, and HTTP routes across languages for grounded context.',
    category: 'Intelligence',
    minPlan: 'free',
    where: 'Dashboard',
  },
  {
    key: 'repo_chat',
    label: 'Repo Q&A Chat',
    summary: 'Answers codebase questions backed by real indexed symbols and file references.',
    category: 'Intelligence',
    minPlan: 'free',
    where: 'PR / Dashboard',
  },
  {
    key: 'auto_docs',
    label: 'Managed Docs',
    summary: 'Updates managed README and API doc sections while preserving all manual edits.',
    category: 'Intelligence',
    minPlan: 'free',
    where: 'PR / Dashboard',
  },
  {
    key: 'repo_audit',
    label: 'Health Audits',
    summary: 'Scores architecture, security, reliability, and maintainability against your repo index.',
    category: 'Intelligence',
    minPlan: 'starter',
    where: 'PR / Dashboard',
  },
  {
    key: 'private_repos',
    label: 'Private Repositories',
    summary: 'Enables PRIX reviews, commands, and dashboard intelligence on private GitHub repos.',
    category: 'Review & Ship',
    minPlan: 'pro',
    where: 'Dashboard',
  },
  {
    key: 'ci_fix',
    label: 'CI Repair PRs',
    summary: 'Proposes targeted compiler or lint repairs from failed Actions runs and opens a draft PR on approval.',
    category: 'CI & Quality',
    minPlan: 'pro',
    where: 'PR',
  },
  {
    key: 'verification',
    label: 'Isolated Verification',
    summary: 'Runs baseline vs. candidate test suites in GitHub Actions with short-lived callback tokens.',
    category: 'CI & Quality',
    minPlan: 'pro',
    where: 'PR / Dashboard',
  },
  {
    key: 'repo_memory',
    label: 'Persistent Repo Memory',
    summary: 'Remembers approved team conventions and recurring pitfalls across future PR reviews.',
    category: 'Intelligence',
    minPlan: 'pro',
    where: 'PR / Dashboard',
  },
  {
    key: 'cross_repo',
    label: 'Connected Apps',
    summary: 'Links producer, consumer, and shared repos to flag breaking cross-repo route/contract changes.',
    category: 'Connected & Autonomous',
    minPlan: 'pro',
    where: 'PR / Dashboard',
  },
  {
    key: 'autonomous_heal',
    label: 'Self-Healing PRs',
    summary: 'Builds a commit-pinned remediation plan requiring explicit approval before modifying code.',
    category: 'Connected & Autonomous',
    minPlan: 'pro',
    where: 'PR / Dashboard',
  },
  {
    key: 'feature_completeness',
    label: 'Completeness Audit',
    summary: 'Checks whether a feature area covers routes, handlers, tests, and edge cases end-to-end.',
    category: 'Connected & Autonomous',
    minPlan: 'pro',
    where: 'PR / Issue',
  },
  {
    key: 'scheduled_audits',
    label: 'Scheduled Audits',
    summary: 'Runs recurring health snapshots on active repositories without manual triggers.',
    category: 'Intelligence',
    minPlan: 'pro_plus',
    where: 'Dashboard',
  },
  {
    key: 'db_aware_reviews',
    label: 'DB-Aware Reviews',
    summary: 'Flags schema, migration, query, and RLS risks using indexed database context.',
    category: 'Connected & Autonomous',
    minPlan: 'pro_plus',
    where: 'PR',
  },
  {
    key: 'issue_implement',
    label: 'Issue-to-PR Implement',
    summary: 'Generates a guarded, hash-pinned implementation run from an issue specification.',
    category: 'Connected & Autonomous',
    minPlan: 'pro_plus',
    where: 'Issue / Dashboard',
  },
  {
    key: 'organizations',
    label: 'Organizations',
    summary: 'Creates shared workspaces with role-based access (owner, admin, member, viewer).',
    category: 'Teams',
    minPlan: 'team',
    where: 'Dashboard',
  },
  {
    key: 'team_standards',
    label: 'Team Standards',
    summary: 'Distributes shared coding and review rules consistently across every org repository.',
    category: 'Teams',
    minPlan: 'team',
    where: 'Dashboard',
  },
  {
    key: 'team_analytics',
    label: 'Team Analytics',
    summary: 'Tracks organization review volume, recurring findings, and resolution trends in one view.',
    category: 'Teams',
    minPlan: 'team',
    where: 'Dashboard',
  },
];

export type CommandCategory =
  | 'Core Review & Fixes'
  | 'Testing, CI & Verify'
  | 'Intelligence & Docs'
  | 'Connected & Autonomous'
  | 'Engineering Helpers';

export interface CommandGuideItem {
  command: string;
  syntax: string;
  category: CommandCategory;
  where: 'PR' | 'Issue' | 'Reply' | 'PR / Issue';
  summary: string;
  minPlan: PlanTier;
  flags?: string;
}

export const COMMAND_GUIDE: readonly CommandGuideItem[] = [
  // Core Review & Fixes
  {
    command: 'review',
    syntax: '!prix review',
    category: 'Core Review & Fixes',
    where: 'PR',
    summary: 'Runs an explicit full review, including oversized PRs and already-reviewed commits.',
    minPlan: 'pro',
  },
  {
    command: 'fix',
    syntax: '!prix fix',
    category: 'Core Review & Fixes',
    where: 'PR',
    summary: 'Applies syntax-verified fixes for review findings and opens a clean helper PR.',
    minPlan: 'free',
  },
  {
    command: 'merge',
    syntax: '!prix merge',
    category: 'Core Review & Fixes',
    where: 'PR',
    summary: 'Creates a conflict-free resolution PR without force-pushing your branch.',
    minPlan: 'free',
    flags: '--new-pr',
  },
  {
    command: 'plan',
    syntax: '!prix plan',
    category: 'Core Review & Fixes',
    where: 'Issue',
    summary: 'Generates a phased engineering plan with affected files, risks, and test checklist.',
    minPlan: 'free',
  },
  {
    command: 'triage',
    syntax: '!prix triage fixed reason',
    category: 'Core Review & Fixes',
    where: 'Reply',
    summary: 'Marks a specific review finding as resolved or reopened right in its thread.',
    minPlan: 'free',
    flags: 'fixed | reopen',
  },
  {
    command: 'config',
    syntax: '!prix config',
    category: 'Core Review & Fixes',
    where: 'PR',
    summary: 'Shows effective base repository settings from your `.prix.yml` configuration.',
    minPlan: 'free',
  },
  {
    command: 'help',
    syntax: '!prix help',
    category: 'Core Review & Fixes',
    where: 'PR / Issue',
    summary: 'Posts a quick reference of available PRIX commands and required permissions.',
    minPlan: 'free',
  },

  // Testing, CI & Verify
  {
    command: 'test',
    syntax: '!prix test --unit',
    category: 'Testing, CI & Verify',
    where: 'PR',
    summary: 'Proposes targeted test drafts for changed code using your repo test runner.',
    minPlan: 'free',
    flags: '--unit | --integration | --edge-cases | --coverage',
  },
  {
    command: 'ci',
    syntax: '!prix ci',
    category: 'Testing, CI & Verify',
    where: 'PR',
    summary: 'Diagnoses failed GitHub Actions runs; repair mode opens a draft PR after approval.',
    minPlan: 'free',
    flags: '--explain | --fix | --approve ID (Pro+)',
  },
  {
    command: 'verify',
    syntax: '!prix verify --full',
    category: 'Testing, CI & Verify',
    where: 'PR',
    summary: 'Compares baseline vs. candidate commits inside your GitHub Actions runner.',
    minPlan: 'pro',
    flags: '--setup | --full | --test ID',
  },
  {
    command: 'readiness',
    syntax: '!prix readiness',
    category: 'Testing, CI & Verify',
    where: 'PR',
    summary: 'Refreshes GitHub check status and reprints the latest verification report at zero cost.',
    minPlan: 'pro',
    flags: '--release --prod',
  },

  // Intelligence & Docs
  {
    command: 'audit',
    syntax: '!prix audit --architecture',
    category: 'Intelligence & Docs',
    where: 'PR / Issue',
    summary: 'Runs a stored repository health audit across architecture, security, or quality.',
    minPlan: 'starter',
    flags: '--architecture | --security | --reliability',
  },
  {
    command: 'remember',
    syntax: '!prix remember rule',
    category: 'Intelligence & Docs',
    where: 'PR / Issue',
    summary: 'Saves an explicit engineering convention so future reviews enforce it automatically.',
    minPlan: 'pro',
  },
  {
    command: 'ask',
    syntax: '!prix ask question',
    category: 'Intelligence & Docs',
    where: 'PR / Issue',
    summary: 'Answers codebase questions with deterministic citations from the repository index.',
    minPlan: 'free',
  },
  {
    command: 'docs',
    syntax: '!prix docs --readme',
    category: 'Intelligence & Docs',
    where: 'PR / Issue',
    summary: 'Generates managed documentation previews ready for review in Dashboard → Docs.',
    minPlan: 'free',
    flags: '--readme | --api | --architecture',
  },

  // Connected & Autonomous
  {
    command: 'impact',
    syntax: '!prix impact --cross-repo',
    category: 'Connected & Autonomous',
    where: 'PR',
    summary: 'Maps downstream consumers and linked workspaces affected by changed interfaces.',
    minPlan: 'pro',
    flags: '--cross-repo',
  },
  {
    command: 'contracts',
    syntax: '!prix contracts',
    category: 'Connected & Autonomous',
    where: 'PR',
    summary: 'Checks producer API routes against linked consumer indexes with private-repo redaction.',
    minPlan: 'pro',
  },
  {
    command: 'heal',
    syntax: '!prix heal',
    category: 'Connected & Autonomous',
    where: 'PR',
    summary: 'Creates a commit-pinned self-healing plan awaiting explicit approval before patching.',
    minPlan: 'pro',
  },
  {
    command: 'implement',
    syntax: '!prix implement',
    category: 'Connected & Autonomous',
    where: 'Issue',
    summary: 'Builds a guarded, approval-gated implementation run from a scoped GitHub issue.',
    minPlan: 'pro_plus',
  },
  {
    command: 'completeness',
    syntax: '!prix completeness area',
    category: 'Connected & Autonomous',
    where: 'PR / Issue',
    summary: 'Audits whether a feature area has routes, logic, docs, and tests wired end-to-end.',
    minPlan: 'pro',
  },

  // Engineering Helpers (write access required; grounded on repo index)
  {
    command: 'refactor',
    syntax: '!prix refactor',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Lists high-leverage refactor candidates spotted across indexed modules.',
    minPlan: 'free',
  },
  {
    command: 'optimize',
    syntax: '!prix optimize',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Highlights hot spots and structural performance candidates worth profiling.',
    minPlan: 'free',
  },
  {
    command: 'split',
    syntax: '!prix split',
    category: 'Engineering Helpers',
    where: 'PR',
    summary: 'Suggests safe boundaries for splitting an oversized PR into smaller reviewable stacks.',
    minPlan: 'free',
  },
  {
    command: 'rebase',
    syntax: '!prix rebase',
    category: 'Engineering Helpers',
    where: 'PR',
    summary: 'Provides safe rebase sequencing and conflict-mitigation guidance for the branch.',
    minPlan: 'free',
  },
  {
    command: 'migrate',
    syntax: '!prix migrate',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Outlines staged migration and upgrade steps with rollback guardrails.',
    minPlan: 'free',
  },
  {
    command: 'issue',
    syntax: '!prix issue',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Drafts structured follow-up issue proposals for deferred bugs or tech debt.',
    minPlan: 'free',
  },
  {
    command: 'release',
    syntax: '!prix release',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Summarizes release notes and pre-publish guardrails before cutting a version.',
    minPlan: 'free',
  },
  {
    command: 'explain',
    syntax: '!prix explain',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Explains how indexed modules, dependencies, and entry points connect together.',
    minPlan: 'free',
  },
  {
    command: 'benchmark',
    syntax: '!prix benchmark',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Proposes repeatable baseline vs. candidate benchmark plans for critical paths.',
    minPlan: 'free',
  },
  {
    command: 'coverage',
    syntax: '!prix coverage',
    category: 'Engineering Helpers',
    where: 'PR',
    summary: 'Identifies untested production files and highest-risk gaps to cover first.',
    minPlan: 'free',
  },
  {
    command: 'reproduce',
    syntax: '!prix reproduce',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Drafts minimal reproduction steps and targeted verification assertions for a bug.',
    minPlan: 'free',
  },
  {
    command: 'clean',
    syntax: '!prix clean',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Flags dead code, stale files, and safe cleanup candidates with guardrails.',
    minPlan: 'free',
  },
  {
    command: 'onboarding',
    syntax: '!prix onboarding',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Builds a concise architecture orientation guide for new contributors.',
    minPlan: 'free',
  },
  {
    command: 'checklist',
    syntax: '!prix checklist',
    category: 'Engineering Helpers',
    where: 'PR / Issue',
    summary: 'Generates a targeted manual QA checklist covering API, UI, DB, and edge cases.',
    minPlan: 'free',
  },
];

export const FEATURE_CATEGORIES: readonly FeatureCategory[] = [
  'Review & Ship',
  'CI & Quality',
  'Intelligence',
  'Connected & Autonomous',
  'Teams',
];

export const COMMAND_CATEGORIES: readonly CommandCategory[] = [
  'Core Review & Fixes',
  'Testing, CI & Verify',
  'Intelligence & Docs',
  'Connected & Autonomous',
  'Engineering Helpers',
];

export function isTierIncluded(activePlan: PlanTier, requiredPlan: PlanTier): boolean {
  return TIER_ORDER.indexOf(activePlan) >= TIER_ORDER.indexOf(requiredPlan);
}
