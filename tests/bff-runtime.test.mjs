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
for (const raw of ['<html>sensitive</html>', JSON.stringify({ error: 'sensitive', stack: 'sensitive' })]) {
  it('scrubs ' + (raw.startsWith('<') ? 'HTML' : 'JSON') + ' upstream failures', async () => {
    const res = await proxy(async () => new Response(raw, { status: 500 }))('auth/user');
    assert.equal(res.status, 500);
    assert.doesNotMatch(await res.text(), /sensitive/);
  });
}
