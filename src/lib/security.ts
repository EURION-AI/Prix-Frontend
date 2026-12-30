/**
 * Client & BFF Proxy Security Helpers
 *
 * Ensures the thin Next.js frontend BFF proxy can never be abused as an
 * open SSRF relay or forward requests to deleted/admin endpoints.
 */

const ALLOWED_PROXY_PREFIXES = [
  'auth/github',
  'auth/callback',
  'auth/logout',
  'auth/user',
  'github/repos',
  'github/config',
  'verification/jobs',
  'verification/callback',
  'entitlements',
  'intelligence/index',
  'intelligence/audits',
  'intelligence/memory',
  'intelligence/chat',
  'intelligence/docs',
  'connected/workspaces',
  'connected/analyze',
  'autonomous/runs',
  'teams/orgs',
  'github/discover-installation',
  'github/validate-installation',
  'github/select-repo',
  'razorpay/checkout',
  'razorpay/verify-payment',
  'razorpay/verify-upgrade',
  'razorpay/pause-subscription',
  'razorpay/resume-subscription',
  'razorpay/cancel-subscription',
  'razorpay/webhook',
  'paypal/checkout',
  'paypal/verify-payment',
  'paypal/capture-upgrade',
  'paypal/suspend-subscription',
  'paypal/activate-subscription',
  'paypal/cancel-subscription',
  'paypal/webhook',
  'subscription/upgrade',
  'subscription/retry-renewal-switch',
  'affiliate/click',
  'affiliate/stats',
  'affiliate/claim',
  'feedback',
  'track/visit',
  'health',
] as const;

const BLOCKED_PATH_SEGMENTS = ['..', '\\', '\0', '//'];

export function isAllowedProxyPath(segments: string[]): boolean {
  if (!Array.isArray(segments) || segments.length === 0) return false;
  for (const seg of segments) {
    if (!seg || BLOCKED_PATH_SEGMENTS.some((bad) => seg.includes(bad))) {
      return false;
    }
  }
  const joined = segments.join('/');
  return ALLOWED_PROXY_PREFIXES.includes(joined as (typeof ALLOWED_PROXY_PREFIXES)[number]);
}

export function isSafeRelativePath(candidate: string | null | undefined, fallback = '/dashboard'): string {
  if (!candidate || typeof candidate !== 'string') return fallback;
  const trimmed = candidate.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.length > 512 ||
    /[\x00-\x1f\x7f]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

export function sanitizeApiError(raw: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (typeof raw === 'string' && raw.length > 0 && raw.length < 220 && !raw.includes('at ') && !raw.includes('ECONN')) {
    return raw;
  }
  return fallback;
}
