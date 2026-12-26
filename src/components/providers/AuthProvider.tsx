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
  subscriptionProvider: string | null;
  queuedPlan: string | null;
  planStartedAt: string | null;
  planExpiresAt: string | null;
  billingDay: number;
  usageLimitCap: number;
  aiBudgetCapUsd?: number;
  aiSpendUsd?: number;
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

  const setUser = useCallback((next: AuthUser | null) => {
    userRef.current = next;
    setUserState(next);
  }, []);

  const refresh = useCallback(async (force = false): Promise<AuthUser | null> => {
    const now = Date.now();
    if (!force && lastFetchRef.current > 0 && now - lastFetchRef.current < AUTH_TTL_MS) {
      return userRef.current;
    }
    if (inflightRef.current) {
      return inflightRef.current;
    }

    const promise = (async () => {
      try {
        const res = await fetch('/api/auth/user', { credentials: 'include' });
        lastFetchRef.current = Date.now();
        if (!res.ok) {
          setUser(null);
          return null;
        }
        const data = await res.json();
        if (data?.authenticated && data.user) {
          setUser(data.user as AuthUser);
          return data.user as AuthUser;
        }
        setUser(null);
        return null;
      } catch {
        setUser(null);
        return null;
      } finally {
        setLoading(false);
        inflightRef.current = null;
      }
    })();

    inflightRef.current = promise;
    return promise;
  }, [setUser]);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } finally {
      lastFetchRef.current = Date.now();
      setUser(null);
    }
  }, [setUser]);

  useEffect(() => {
    void refresh(false);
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
    [user, loading, refresh, setUser, logout]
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
