/**
 * Thin Server-Side BFF Proxy -> HF Space Backend (`PRIX_BACKEND_URL`)
 *
 * Security design:
 *   - ZERO DATABASE_URL, payment secrets, or GitHub secrets live on Vercel!
 *   - Strict allowlist (`isAllowedProxyPath`) blocks SSRF, path traversal,
 *     and deleted admin/mock routes (`admin/migrate`, `affiliate/generate`, etc.).
 *   - Injects server-only `Authorization: Bearer $PRIX_API_SECRET`.
 *   - Forwards `cookie` and `set-cookie` cleanly for signed HttpOnly sessions.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isAllowedProxyPath } from '@/lib/security';

export const dynamic = 'force-dynamic';

function getBackendUrl(): string | null {
  const raw = process.env.PRIX_BACKEND_URL;
  if (!raw) return null;
  return raw.replace(/\/$/, '');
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
  const contentType = req.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  const cookie = req.headers.get('cookie');
  if (cookie) headers.set('cookie', cookie);
  const rzpSig = req.headers.get('x-razorpay-signature');
  if (rzpSig) headers.set('x-razorpay-signature', rzpSig);
  const ua = req.headers.get('user-agent');
  if (ua) headers.set('user-agent', ua);
  const xff = req.headers.get('x-forwarded-for');
  if (xff) headers.set('x-forwarded-for', xff);
  const origin = req.headers.get('origin');
  if (origin) headers.set('origin', origin);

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
    });

    const location = upstream.headers.get('location');
    if (upstream.status >= 300 && upstream.status < 400 && location) {
      const redirectRes = NextResponse.redirect(location, upstream.status);
      const setCookie = upstream.headers.get('set-cookie');
      if (setCookie) redirectRes.headers.set('set-cookie', setCookie);
      return redirectRes;
    }

    const resBody = await upstream.arrayBuffer();
    const resHeaders = new Headers();
    const upContentType = upstream.headers.get('content-type');
    if (upContentType) resHeaders.set('content-type', upContentType);

    // Forward multiple Set-Cookie headers intact
    const getSetCookie = (upstream.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
    if (typeof getSetCookie === 'function') {
      for (const c of getSetCookie.call(upstream.headers)) {
        resHeaders.append('set-cookie', c);
      }
    } else {
      const single = upstream.headers.get('set-cookie');
      if (single) resHeaders.set('set-cookie', single);
    }

    return new NextResponse(resBody, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch {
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
