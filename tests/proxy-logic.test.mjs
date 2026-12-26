import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isAllowedProxyPath,
  isSafeRelativePath,
  sanitizeApiError,
} from '../src/lib/security.ts';

describe('BFF Proxy Security & Input Sanitization (Runtime)', () => {
  it('allows legitimate SaaS and webhook proxy routes', () => {
    const allowed = [
      ['auth', 'github'],
      ['auth', 'callback'],
      ['auth', 'logout'],
      ['auth', 'user'],
      ['github', 'repos'],
      ['github', 'select-repo'],
      ['razorpay', 'checkout'],
      ['razorpay', 'verify-payment'],
      ['razorpay', 'verify-upgrade'],
      ['razorpay', 'webhook'],
      ['paypal', 'checkout'],
      ['paypal', 'verify-payment'],
      ['paypal', 'capture-upgrade'],
      ['paypal', 'webhook'],
      ['subscription', 'upgrade'],
      ['affiliate', 'stats'],
      ['affiliate', 'claim'],
      ['feedback'],
      ['health'],
    ];
    for (const segs of allowed) {
      assert.equal(isAllowedProxyPath(segs), true, `Expected allowed: ${segs.join('/')}`);
    }
  });

  it('blocks path traversal, SSRF, deleted admin routes, and prototype tricks', () => {
    const blocked = [
      [],
      ['admin', 'migrate'],
      ['admin', 'cleanup'],
      ['affiliate', 'generate'],
      ['..', 'etc', 'passwd'],
      ['auth', '..', 'admin'],
      ['auth\\callback'],
      ['auth\0user'],
      ['//evil.com/steal'],
      ['http://169.254.169.254/latest/meta-data'],
      ['__proto__'],
      ['constructor'],
      ['toString'],
      ['auth', 'user', 'extra'],
      [''],
    ];
    for (const segs of blocked) {
      assert.equal(isAllowedProxyPath(segs), false, `Expected blocked: ${JSON.stringify(segs)}`);
    }
  });

  it('blocks open redirects via isSafeRelativePath', () => {
    assert.equal(isSafeRelativePath('/dashboard'), '/dashboard');
    assert.equal(isSafeRelativePath('/checkout?plan=pro'), '/checkout?plan=pro');
    assert.equal(isSafeRelativePath('https://evil.com'), '/dashboard');
    assert.equal(isSafeRelativePath('//evil.com/phish'), '/dashboard');
    assert.equal(isSafeRelativePath('/\\evil.com'), '/dashboard');
    assert.equal(isSafeRelativePath('javascript:alert(1)'), '/dashboard');
    assert.equal(isSafeRelativePath(null), '/dashboard');
    assert.equal(isSafeRelativePath(''), '/dashboard');
  });

  it('scrubs stack traces, connection errors, and oversized errors', () => {
    assert.equal(sanitizeApiError('Invalid plan or region'), 'Invalid plan or region');
    assert.equal(
      sanitizeApiError('Error: boom\n    at Object.handler (/app/server.js:10:5)'),
      'Something went wrong. Please try again.'
    );
    assert.equal(
      sanitizeApiError('connect ECONNREFUSED 127.0.0.1:5432'),
      'Something went wrong. Please try again.'
    );
    assert.equal(sanitizeApiError('x'.repeat(300)), 'Something went wrong. Please try again.');
    assert.equal(sanitizeApiError({ raw: 'object' }), 'Something went wrong. Please try again.');
  });
});
