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
import { isAllowedProxyPath } from '@/lib/security';

export const dynamic = 'force-dynamic';

const UPSTREAM_TIMEOUT_MS = 15_000;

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
  const single = from.get('set-cookie');
  if (single) {
    to.set('set-cookie', single);
  }
}

async function handleProxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  if (!isAllowedProxyPath(path)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const backendUrl = getBackendUrl();
  if (!backendUrl) {
    return NextResponse.json(
      { error: 'Backend service URL is not configured.' },
      { status: 503 }
    );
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

  const apiSecret = process.env.PRIX_API_SECRET;
  if (apiSecret) {
    headers.set('authorization', `Bearer ${apiSecret}`);
  }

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
      const redirectRes = NextResponse.redirect(location, upstream.status);
      appendSetCookies(upstream.headers, redirectRes.headers);
      return redirectRes;
    }

    const resBody = await upstream.arrayBuffer();
    const resHeaders = new Headers();
    const upContentType = upstream.headers.get('content-type');
    if (upContentType) resHeaders.set('content-type', upContentType);
    const cacheControl = upstream.headers.get('cache-control');
    if (cacheControl) resHeaders.set('cache-control', cacheControl);

    appendSetCookies(upstream.headers, resHeaders);

    return new NextResponse(resBody, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch (err: unknown) {
    const errName = err instanceof Error ? err.name : '';
    if (errName === 'TimeoutError' || errName === 'AbortError') {
      return NextResponse.json(
        { error: 'PRIX backend timed out. Please retry.' },
        { status: 504 }
      );
    }
    return NextResponse.json(
      { error: 'Unable to reach PRIX backend service.' },
      { status: 502 }
    );
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, ctx);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, ctx);
}
