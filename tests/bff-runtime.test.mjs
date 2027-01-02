import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
import * as pricing from '../src/lib/pricing.ts';
import * as security from '../src/lib/security.ts';

const require = createRequire(import.meta.url);
const { NextRequest } = require('next/server');
const code = ts.transpileModule(
  readFileSync(new URL('../src/app/api/[...path]/route.ts', import.meta.url), 'utf8'),
  { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } },
).outputText;
const site = 'https://www.prixai.xyz';
function proxy(fetch) {
  const api = {};
  const env = { PRIX_BACKEND_URL: 'https://service.example', PRIX_API_SECRET: 'test-secret', VERCEL: '1' };
  const deps = { '@/lib/pricing': pricing, '@/lib/security': security, 'next/server': require('next/server') };
  Function('require', 'exports', 'fetch', 'process', code)((id) => deps[id], api, fetch, { env });
  return (path, method = 'GET', headers = {}) =>
    api[method](new NextRequest(site + '/api/' + path, { method, headers }), {
      params: Promise.resolve({ path: path.split('/') }),
    });
}
it('keeps config on the exact authenticated BFF route', async () => {
  const handler = proxy(async (url, init) => {
    assert.equal(String(url), 'https://service.example/api/github/config');
    assert.equal(init.method, 'POST');
    return Response.json({valid:false, warning:'Unknown review setting.'});
  });
  const result = await handler('github/config','POST',{origin:site});
  assert.equal((await result.json()).valid,false);
  assert.equal((await handler('github/config','POST',{origin:'https://other.example'})).status,403);
  assert.equal((await handler('github/config/extra','POST',{origin:site})).status,404);
});
it('keeps internal endpoints blocked and strips PRIX_API_SECRET on verification/callback',async()=>{
  const seen=[];
  const handler=proxy(async(url,init)=>{
    seen.push({url:String(url),auth:init.headers.get('authorization')});
    return Response.json({jobs:[]});
  });
  assert.equal((await handler('verification/callback','POST',{origin:site})).status,200);
  assert.equal((await handler('verification/callback','POST',{origin:site,authorization:'Bearer job-hmac-token'})).status,200);
  assert.equal(seen[0].auth,null);
  assert.equal(seen[1].auth,'Bearer job-hmac-token');
  assert.equal((await handler('verification/worker','POST',{origin:site})).status,404);
  assert.equal((await handler('verification/jobs','POST',{origin:'https://other.example'})).status,403);
  assert.equal((await handler('verification/jobs','POST',{origin:site})).status,200);
  assert.equal(seen[2].auth,'Bearer test-secret');
});
it('allows exact Phase 3 intelligence and entitlements routes while blocking cross-origin and subpaths', async () => {
  const handler = proxy(async () => Response.json({ ok: true }));
  for (const route of ['entitlements', 'intelligence/index', 'intelligence/audits', 'intelligence/memory', 'intelligence/chat', 'intelligence/docs', 'connected/workspaces', 'connected/analyze', 'autonomous/runs', 'teams/orgs']) {
    assert.equal((await handler(route, 'POST', { origin: site })).status, 200);
    assert.equal((await handler(route, 'POST', { origin: 'https://evil.example' })).status, 403);
    assert.equal((await handler(route + '/admin', 'POST', { origin: site })).status, 404);
  }
});
it('removes old mount and toggle entry points', async () => {
  for (const path of ['github/mount', 'github/toggle-install'])
    assert.equal((await proxy(() => assert.fail())(path, 'POST')).status, 404);
});
it('rejects cross-origin browser mutations before forwarding', async () => {
  assert.equal(
    (await proxy(() => assert.fail())('auth/logout', 'POST', { origin: 'https://example.org' })).status,
    403,
  );
});
it('forwards a trusted country and session while replacing incoming credentials', async () => {
  let headers;
  const response = await proxy(async (url, init) => {
    headers = init.headers;
    return Response.json({ success: true });
  })('paypal/checkout', 'POST', {
    origin: site,
    cookie: 'session=test',
    'x-vercel-ip-country': 'JP',
    'x-prix-region': 'IN',
    authorization: 'bad',
  });
  assert.equal(response.status, 200);
  assert.equal(headers.get('x-prix-region'), 'JP');
  assert.equal(headers.get('authorization'), 'Bearer test-secret');
  assert.equal(headers.get('cookie'), 'session=test');
});
it('preserves multiple independent secure cookies on redirects', async () => {
  const headers = new Headers({ location: site + '/dashboard' });
  for (const key of ['session', 'token', 'state'])
    headers.append('set-cookie', key + '=; Max-Age=0; HttpOnly; Secure; SameSite=Lax; Path=/');
  const res = await proxy(async () => new Response(null, { status: 302, headers }))('auth/callback');
  assert.equal(res.status, 302);
  const cookies = res.headers.getSetCookie();
  assert.equal(cookies.length, 3);
  for (const c of cookies) assert.match(c, /HttpOnly; Secure; SameSite=Lax/);
});
it('blocks arbitrary redirect hosts', async () => {
  const res = await proxy(async () => Response.redirect('https://example.org'))('auth/callback');
  assert.equal(res.status, 502);
});
it('shows checkout guidance without exposing upstream payment errors', async () => {
  for (const [status, code, expected] of [
    [409, 'checkout_pending', /still pending/],
    [409, 'checkout_expired', /start a new checkout/],
    [409, 'checkout_region_changed', /select your plan again/],
    [503, 'checkout_pending', /couldn’t confirm/],
    [503, 'checkout_unavailable', /temporarily unavailable/],
  ]) {
    const handler = proxy(async () => Response.json({code, error: 'internal secret'}, {status}));
    const result = await handler('razorpay/checkout', 'POST', {origin: site});
    assert.equal(result.status, status);
    assert.match((await result.json()).error, expected);
    const unrelated = await handler('razorpay/verify-payment', 'POST', {origin: site});
    const text = (await unrelated.json()).error;
    assert.doesNotMatch(text, expected);
    assert.doesNotMatch(text, /internal secret/);
  }
});
for (const raw of ['<html>sensitive</html>', JSON.stringify({ error: 'sensitive', stack: 'sensitive' })]) {
  it('scrubs ' + (raw.startsWith('<') ? 'HTML' : 'JSON') + ' upstream failures', async () => {
    const res = await proxy(async () => new Response(raw, { status: 500 }))('auth/user');
    assert.equal(res.status, 500);
    assert.doesNotMatch(await res.text(), /sensitive/);
  });
}
it('blocks encoded path traversal and handles upstream network exceptions cleanly', async () => {
  const safeHandler = proxy(async () => assert.fail('must not forward'));
  assert.equal((await safeHandler('..%2Fverification%2Fworker', 'POST', { origin: site })).status, 404);
  assert.equal((await safeHandler('auth/../../admin', 'GET')).status, 404);

  const failingHandler = proxy(async () => { throw new Error('ECONNREFUSED postgres://secret@db'); });
  const res = await failingHandler('entitlements', 'GET');
  assert.ok(res.status >= 500);
  const text = await res.text();
  assert.doesNotMatch(text, /postgres|secret|ECONNREFUSED/i);
});
it('supports GET on entitlements while blocking unallowlisted mutations and webhook spoofing', async () => {
  const handler = proxy(async () => Response.json({ plan: 'free' }));
  assert.equal((await handler('entitlements', 'GET')).status, 200);
  assert.equal((await handler('teams/orgs/delete-all', 'POST', { origin: site })).status, 404);
  assert.equal((await handler('autonomous/internal', 'POST', { origin: site })).status, 404);
  assert.equal((await handler('connected/workspaces/secret', 'POST', { origin: site })).status, 404);
});
it('forwards next query param on auth/github and preserves state + next HttpOnly cookies', async () => {
  let seenUrl = '';
  const handler = proxy(async (url) => {
    seenUrl = String(url);
    const headers = new Headers({ 'content-type': 'application/json' });
    headers.append('set-cookie', 'prix_oauth_state=abc; Path=/; HttpOnly; SameSite=Lax');
    headers.append('set-cookie', 'prix_oauth_next=%2Fcheckout%3Fplan%3Dpro; Path=/; HttpOnly; SameSite=Lax');
    return new Response(JSON.stringify({ url: 'https://github.com/login/oauth/authorize' }), { status: 200, headers });
  });
  const req = new NextRequest(site + '/api/auth/github?next=%2Fcheckout%3Fplan%3Dpro', { method: 'GET' });
  const api = {};
  const env = { PRIX_BACKEND_URL: 'https://service.example', PRIX_API_SECRET: 'test-secret', VERCEL: '1' };
  const deps = { '@/lib/pricing': pricing, '@/lib/security': security, 'next/server': require('next/server') };
  Function('require', 'exports', 'fetch', 'process', code)((id) => deps[id], api, async (u) => {
    seenUrl = String(u);
    const headers = new Headers({ 'content-type': 'application/json' });
    headers.append('set-cookie', 'prix_oauth_state=abc; Path=/; HttpOnly; SameSite=Lax');
    headers.append('set-cookie', 'prix_oauth_next=%2Fcheckout%3Fplan%3Dpro; Path=/; HttpOnly; SameSite=Lax');
    return new Response(JSON.stringify({ url: 'https://github.com/login/oauth/authorize' }), { status: 200, headers });
  }, { env });
  const res = await api.GET(req, { params: Promise.resolve({ path: ['auth', 'github'] }) });
  assert.equal(res.status, 200);
  assert.match(seenUrl, /\/api\/auth\/github\?next=%2Fcheckout%3Fplan%3Dpro$/);
  assert.equal(res.headers.getSetCookie().length, 2);
  void handler;
});
it('tightens isSafeRelativePath against control chars, protocol-relative URLs, and oversized paths', () => {
  assert.equal(security.isSafeRelativePath('/checkout?plan=pro'), '/checkout?plan=pro');
  assert.equal(security.isSafeRelativePath('//evil.example', '/dashboard'), '/dashboard');
  assert.equal(security.isSafeRelativePath('/\\evil.example', '/dashboard'), '/dashboard');
  assert.equal(security.isSafeRelativePath('/checkout\r\nHeader: x', '/dashboard'), '/dashboard');
  assert.equal(security.isSafeRelativePath('/' + 'x'.repeat(600), '/dashboard'), '/dashboard');
});
it('preserves allowlisted 409 messages on affiliate/claim while scrubbing unknown errors', async () => {
  const friendly = 'Claim after your managed subscription ends. Your reward is saved.';
  const allowedRes = await proxy(async () => Response.json({ error: friendly }, { status: 409 }))(
    'affiliate/claim',
    'POST',
    { origin: site },
  );
  assert.equal(allowedRes.status, 409);
  assert.equal((await allowedRes.json()).error, friendly);

  const scrubbedRes = await proxy(async () => Response.json({ error: 'internal sql secret' }, { status: 409 }))(
    'affiliate/claim',
    'POST',
    { origin: site },
  );
  assert.equal(scrubbedRes.status, 409);
  assert.doesNotMatch(JSON.stringify(await scrubbedRes.json()), /sql secret/i);
});
it('preserves safe repo restriction codes and messages on select-repo and intelligence routes only', async () => {
  const selectRepoHandler = proxy(async () =>
    Response.json({ code: 'private_repo_restricted', error: 'internal stack' }, { status: 403 }),
  );
  const privRes = await selectRepoHandler('github/select-repo', 'POST', { origin: site });
  assert.equal(privRes.status, 403);
  const privBody = await privRes.json();
  assert.equal(privBody.code, 'private_repo_restricted');
  assert.match(privBody.error, /Private repositories require Pro/i);
  assert.doesNotMatch(privBody.error, /internal stack/i);

  const intelRes = await selectRepoHandler('intelligence/audits', 'POST', { origin: site });
  assert.equal(intelRes.status, 403);
  assert.equal((await intelRes.json()).code, 'private_repo_restricted');

  const unrelatedRes = await selectRepoHandler('auth/user', 'GET');
  assert.equal(unrelatedRes.status, 403);
  const unrelatedBody = await unrelatedRes.json();
  assert.equal(unrelatedBody.code, undefined);
  assert.doesNotMatch(unrelatedBody.error, /Private repositories/i);

  const limitHandler = proxy(async () =>
    Response.json({ code: 'repo_limit_reached', error: 'internal detail' }, { status: 403 }),
  );
  const limitRes = await limitHandler('github/select-repo', 'POST', { origin: site });
  assert.equal(limitRes.status, 403);
  const limitBody = await limitRes.json();
  assert.equal(limitBody.code, 'repo_limit_reached');
  assert.match(limitBody.error, /up to 5 active repositories/i);
  assert.doesNotMatch(limitBody.error, /internal detail/i);

  const intelLimitRes = await limitHandler('intelligence/audits', 'POST', { origin: site });
  assert.equal(intelLimitRes.status, 403);
  assert.equal((await intelLimitRes.json()).code, undefined);
});
