'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { PlanTier } from '@/lib/pricing';

export interface AuthUser {
  id?: string;
  githubId: number;
  username: string;
  email: string | null;
  avatarUrl: string | null;
  plan: PlanTier;
  selectedRepos: string[];
  githubInstallationId: number | null;
  installationStatus: string;
  prsReviewed: number;
  subscriptionId: string | null;
  renewalPlan: PlanTier | null;
  renewalSwitchStatus?: 'scheduled' | 'approval_required' | 'pending_retry' | 'manual_required' | null;
  renewalSwitchPlan?: PlanTier | null;
  renewalSwitchError?: string | null;
  renewalApprovalUrl?: string | null;
  subscriptionProvider: string | null;
  queuedPlan: string | null;
  planStartedAt: string | null;
  planExpiresAt: string | null;
  billingDay: number;
  usageLimitCap: number;
  usagePercent: number;
  usageUsed: number;
  usageLimit: number;
  usageMode: 'free_only' | 'lite' | 'full';
  subscriptionStatus:
    | 'none'
    | 'pending'
    | 'active'
    | 'paused'
    | 'past_due'
    | 'cancel_at_period_end'
    | 'cancelled'
    | 'halted'
    | 'expired';
  cancelAtPeriodEnd: boolean;
  pausedAt: string | null;
  lastPaymentError: string | null;
  resetsAt: string | null;
  plans: number;
  fixes: number;
  dailyReviews: number;
  createdAt: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  authenticated: boolean;
  loading: boolean;
  refresh: (force?: boolean) => Promise<AuthUser | null>;
  setUser: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
}

const AUTH_TTL_MS = 30_000;

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Shared client-side AuthProvider:
 *   - Deduplicates concurrent `/api/auth/user` requests into a single in-flight fetch.
 *   - Caches auth state briefly (30s) so navigating between `/`, `/pricing`,
 *     `/dashboard`, `/profile`, and `/affiliate` feels instant with zero spam calls.
 *   - `refresh(true)` forces a fresh backend check (e.g., after installing GitHub App).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const lastFetchRef = useRef<number>(0);
  const inflightRef = useRef<Promise<AuthUser | null> | null>(null);
  const userRef = useRef<AuthUser | null>(null);
  const generation = useRef(0);
  const setUser = useCallback((next: AuthUser | null) => {
    userRef.current = next;
    setUserState(next);
  }, []);

  const refresh = useCallback(
    async (force = false): Promise<AuthUser | null> => {
      const now = Date.now();
      if (!force && lastFetchRef.current > 0 && now - lastFetchRef.current < AUTH_TTL_MS) {
        return userRef.current;
      }
      if (!force && inflightRef.current) return inflightRef.current;
      const ticket = ++generation.current;
      const promise: Promise<AuthUser | null> = (async (): Promise<AuthUser | null> => {
        try {
          const res = await fetch('/api/auth/user', { credentials: 'include' });
          const data = res.ok ? await res.json() : null;
          if (ticket !== generation.current) return inflightRef.current ?? userRef.current;
          if (
            res.status !== 401 &&
            (!res.ok ||
              !data?.authenticated ||
              !Number.isSafeInteger(data.user?.githubId) ||
              !Array.isArray(data.user.selectedRepos) || !data.user.selectedRepos.every((repo:unknown)=>typeof repo==='string') ||
              !Number.isFinite(data.user.usagePercent) || !Number.isSafeInteger(data.user.usageLimit) ||
              !['full','lite','free_only'].includes(data.user.usageMode) ||
              (data.user.renewalPlan!=null && !['starter','pro','pro_plus','team'].includes(data.user.renewalPlan)) ||
              !['free', 'starter', 'pro', 'pro_plus', 'team'].includes(data.user.plan))
          )
            throw new Error('Profile unavailable');
          lastFetchRef.current = Date.now();
          setUser(data?.user ?? null);
          return data?.user ?? null;
        } finally {
          if (ticket === generation.current) {
            setLoading(false);
            inflightRef.current = null;
          }
        }
      })();

      inflightRef.current = promise;
      return promise;
    },
    [setUser],
  );

  const logout = useCallback(async () => {
    generation.current++;
    inflightRef.current = null;
    const res = await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    if (!res.ok) throw new Error('Logout failed');
    generation.current++;
    inflightRef.current = null;
    lastFetchRef.current = Date.now();
    try {
      sessionStorage.removeItem('prix.pending');
    } catch {}
    setUser(null);
    setLoading(false);
  }, [setUser]);

  useEffect(() => {
    void refresh(false).catch(() => undefined);
  }, [refresh]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authenticated: Boolean(user),
      loading,
      refresh,
      setUser,
      logout,
    }),
    [user, loading, refresh, setUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
