/**
 * Thin Server-Side BFF Proxy -> HF Space Backend (`PRIX_BACKEND_URL`)
 *
 * Security design:
 *   - ZERO DATABASE_URL, payment secrets, or GitHub secrets live on Vercel!
 *   - Strict allowlist (`isAllowedProxyPath`) blocks SSRF, path traversal,
 *     and deleted admin/mock routes (`admin/migrate`, `affiliate/generate`, etc.).
 *   - Injects server-only `Authorization: Bearer $PRIX_API_SECRET`.
 *   - Forwards `cookie` and ALL `set-cookie` headers cleanly (including on 3xx redirects)
 *     so multi-cookie OAuth callbacks (`prix_session`, `prix_gh_token`, clearing state) stay intact.
 *   - Enforces upstream `AbortSignal.timeout()` so slow/cold backend calls fail fast.
 */

import { NextRequest, NextResponse } from 'next/server';
import { FREE_MAX_REPOS, mapCountryToRegion } from '@/lib/pricing';
import { isAllowedProxyPath } from '@/lib/security';

export const dynamic = 'force-dynamic';

const UPSTREAM_TIMEOUT_MS = 35_000;

const FORWARDED_REQUEST_HEADERS = [
  'content-type',
  'cookie',
  'x-razorpay-signature',
  'paypal-transmission-id',
  'paypal-transmission-time',
  'paypal-cert-url',
  'paypal-auth-algo',
  'paypal-transmission-sig',
  'user-agent',
  'x-forwarded-for',
  'origin',
] as const;

function getBackendUrl(): string | null {
  const raw = process.env.PRIX_BACKEND_URL;
  if (!raw) return null;
  return raw.replace(/\/$/, '');
}

function appendSetCookies(from: Headers, to: Headers): void {
  const getSetCookie = (from as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  if (typeof getSetCookie === 'function') {
    const cookies = getSetCookie.call(from);
    if (cookies.length > 0) {
      for (const c of cookies) {
        to.append('set-cookie', c);
      }
      return;
    }
  }
  const combined = from.get('set-cookie');
  for (const cookie of combined?.split(/,(?=\s*[^;,=\s]+=)/) ?? []) to.append('set-cookie', cookie.trim());
}

async function handleProxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  const { path } = await context.params;
  if (!isAllowedProxyPath(path)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const backendUrl = getBackendUrl();
  if (!backendUrl) {
    return NextResponse.json({ error: 'Backend service URL is not configured.' }, { status: 503 });
  }

  const target = new URL(`${backendUrl}/api/${path.join('/')}`);
  req.nextUrl.searchParams.forEach((value, key) => {
    target.searchParams.append(key, value);
  });

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const val = req.headers.get(name);
    if (val) headers.set(name, val);
  }

  // Next can normalize the loopback host or expose the internal reverse proxy origin.
  const publicOrigin = new URL(
    process.env.PRIX_PUBLIC_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin,
  ).origin;
  const routePath = path.join('/');
  const isVerificationCallback = routePath === 'verification/callback';
  const apiSecret = process.env.PRIX_API_SECRET;
  if (isVerificationCallback) {
    // Server-to-server GitHub Actions callback uses its own short-lived HMAC job token.
    const incomingAuth = req.headers.get('authorization');
    if (incomingAuth) {
      headers.set('authorization', incomingAuth);
    }
  } else if (apiSecret) {
    headers.set('authorization', `Bearer ${apiSecret}`);
  }
  const country =
    process.env.VERCEL === '1'
      ? req.headers.get('x-vercel-ip-country')
      : process.env.PRIX_TRUST_CLOUDFLARE === 'true'
        ? req.headers.get('cf-ipcountry')
        : null;
  headers.set('x-prix-region', mapCountryToRegion(country?.trim().toUpperCase() || 'US'));
  if (
    req.method === 'POST' &&
    !path.includes('webhook') &&
    !isVerificationCallback &&
    req.headers.get('origin') !== publicOrigin
  )
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const method = req.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const body = hasBody ? await req.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(target.toString(), {
      method,
      headers,
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    const location = upstream.headers.get('location');
    if (upstream.status >= 300 && upstream.status < 400 && location) {
      const dest = new URL(location, publicOrigin);
      if (dest.origin !== publicOrigin && dest.origin !== 'https://github.com')
        return NextResponse.json({ error: 'Unexpected redirect' }, { status: 502 });
      const redirectRes = NextResponse.redirect(dest, upstream.status);
      appendSetCookies(upstream.headers, redirectRes.headers);
      return redirectRes;
    }

    const resBody = upstream.ok ? await upstream.arrayBuffer() : null;
    const resHeaders = new Headers();
    const upContentType = upstream.headers.get('content-type');
    if (upContentType) resHeaders.set('content-type', upContentType);
    resHeaders.set('cache-control', 'private, no-store');

    appendSetCookies(upstream.headers, resHeaders);
    if (!upstream.ok) {
      const id = crypto.randomUUID();
      console.warn('API request failed', { id, route: path.join('/'), status: upstream.status });
      const json = await upstream.json().catch(() => null);
      const install =
        json?.code === 'app_not_installed' &&
        typeof json.installUrl === 'string' &&
        json.installUrl.startsWith('https://github.com/');
      const SAFE_AFFILIATE_CONFLICTS = new Set([
        'Claim after your managed subscription ends. Your reward is saved.',
        'Reward has already been claimed on this account.',
      ]);
      const safeAffiliateError =
        path.join('/') === 'affiliate/claim' &&
        upstream.status === 409 &&
        typeof json?.error === 'string' &&
        SAFE_AFFILIATE_CONFLICTS.has(json.error)
          ? json.error
          : null;
      const checkoutErrors = new Map([
        ['409:checkout_conflict', 'You already have an active subscription or open checkout. Open Billing to upgrade or manage your current plan.'],
        ['409:checkout_pending', 'A previous checkout is still pending. If you already paid, check Billing before trying again.'],
        ['503:checkout_pending', 'We couldn’t confirm whether checkout started. If you already paid, check Billing before trying again.'],
        ['409:checkout_expired', 'Your previous checkout expired. You can start a new checkout.'],
        ['409:checkout_region_changed', 'Your billing region changed. Go back to Pricing and select your plan again.'],
        ['409:upgrade_provider_mismatch', 'Upgrades must use your current subscription payment provider.'],
        ['403:paypal_region_unavailable', 'PayPal upgrades are unavailable in your region. Manage your current subscription in Billing.'],
        ['403:upgrade_ineligible', 'This plan transition is not available as a one-time upgrade. Manage your plan in Billing.'],
        ['503:upgrade_unavailable', 'Could not start the upgrade checkout right now. Please try again.'],
        ['503:checkout_unavailable', 'Razorpay checkout is temporarily unavailable. Please try again later.'],
      ]);
      const routeKey = path.join('/');
      const safeRestrictionErrors = new Map([
        ['403:private_repo_restricted', 'Private repositories require Pro or higher. Upgrade to unlock PRIX on private repos.'],
        ['403:repo_limit_reached', `Free plan supports up to ${FREE_MAX_REPOS} active repositories. Disable one or upgrade for unlimited repositories.`],
      ]);
      const restrictionCode =
        typeof json?.code === 'string' &&
        ((routeKey === 'github/select-repo' &&
          (json.code === 'private_repo_restricted' || json.code === 'repo_limit_reached')) ||
          (routeKey.startsWith('intelligence/') && json.code === 'private_repo_restricted')) &&
        safeRestrictionErrors.has(`${upstream.status}:${json.code}`)
          ? json.code
          : undefined;
      const safeRestrictionError = restrictionCode
        ? safeRestrictionErrors.get(`${upstream.status}:${restrictionCode}`)
        : undefined;
      const safeCheckoutError =
        typeof json?.code === 'string' &&
        ['razorpay/checkout', 'paypal/checkout', 'subscription/upgrade'].includes(routeKey)
          ? checkoutErrors.get(`${upstream.status}:${json.code}`)
          : undefined;
      resHeaders.set('content-type', 'application/json');
      return new NextResponse(
        JSON.stringify({
          error:
            safeCheckoutError ?? safeAffiliateError ?? safeRestrictionError ?? (upstream.status === 401
              ? 'Please sign in again.'
              : upstream.status === 409
                ? 'Request conflicts with current state. Refresh and retry.'
                : 'Request failed. Please retry.'),
          requestId: id,
          ...(install ? { code: json.code, installUrl: json.installUrl } : {}),
          ...(restrictionCode ? { code: restrictionCode } : {}),
        }),
        { status: upstream.status, headers: resHeaders },
      );
    }
    return new NextResponse(resBody, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch (err: unknown) {
    const errName = err instanceof Error ? err.name : '';
    if (errName === 'TimeoutError' || errName === 'AbortError') {
      return NextResponse.json({ error: 'PRIX backend timed out. Please retry.' }, { status: 504 });
    }
    return NextResponse.json({ error: 'Unable to reach PRIX backend service.' }, { status: 502 });
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, ctx);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, ctx);
}
