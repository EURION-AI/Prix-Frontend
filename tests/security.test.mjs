import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

function readText(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

describe('Frontend Security & Architecture Checks', () => {
  it('contains zero Vercel secret leaks or deprecated unsafe files', () => {
    const forbiddenFiles = [
      'src/lib/paypal.ts',
      'src/app/api/admin/migrate/route.ts',
      'src/app/api/admin/cleanup/route.ts',
      'src/app/api/affiliate/generate/route.ts',
      'dev.db',
      'logo.png',
      '__MACOSX',
      'scratch',
    ];
    for (const rel of forbiddenFiles) {
      assert.equal(fs.existsSync(path.join(root, rel)), false, `Forbidden file should not exist: ${rel}`);
    }
  });

  it('BFF proxy enforces allowlist, path traversal guard, multi-cookie redirects, timeouts, and PRIX_API_SECRET', () => {
    const proxy = readText('src/app/api/[...path]/route.ts');
    const sec = readText('src/lib/security.ts');
    const nextCfg = readText('next.config.mjs');
    assert.match(proxy, /isAllowedProxyPath/);
    assert.match(proxy, /PRIX_BACKEND_URL/);
    assert.match(proxy, /PRIX_API_SECRET/);
    assert.match(proxy, /redirect:\s*'manual'/);
    assert.match(proxy, /AbortSignal\.timeout/);
    assert.match(proxy, /appendSetCookies\(upstream\.headers,\s*redirectRes\.headers\)/);
    assert.match(proxy, /paypal-transmission-sig/);
    assert.doesNotMatch(proxy, /NEXT_PUBLIC_BACKEND_URL/);
    assert.doesNotMatch(proxy, /process\.env\.DATABASE_URL/);
    assert.match(sec, /paypal\/capture-upgrade/);
    assert.match(sec, /razorpay\/verify-upgrade/);
    assert.doesNotMatch(sec, /admin\/migrate/);
    assert.doesNotMatch(sec, /affiliate\/generate/);
    assert.match(sec, /\.\./);
    assert.match(nextCfg, /poweredByHeader:\s*false/);
    assert.match(nextCfg, /X-Content-Type-Options/);
  });

  it('Shares auth state via AuthProvider without per-page fetch duplication', () => {
    const layout = readText('src/app/layout.tsx');
    const header = readText('src/components/layout/SiteHeader.tsx');
    const dashboard = readText('src/app/dashboard/page.tsx');
    const profile = readText('src/app/dashboard/profile/page.tsx');
    const login = readText('src/app/login/page.tsx');
    const provider = readText('src/components/providers/AuthProvider.tsx');
    assert.match(layout, /<AuthProvider>/);
    assert.match(provider, /inflightRef/);
    assert.match(header, /useAuth\(/);
    assert.doesNotMatch(header, /\/api\/auth\/user/);
    assert.match(dashboard, /useAuth\(/);
    assert.doesNotMatch(dashboard, /\/api\/auth\/user/);
    assert.match(profile, /useAuth\(/);
    assert.doesNotMatch(profile, /\/api\/auth\/user/);
    assert.match(login, /useAuth\(/);
    assert.doesNotMatch(login, /\/api\/auth\/user/);
  });

  it('SiteHeader preserves the animated fluid pill navbar across all routes', () => {
    const header = readText('src/components/layout/SiteHeader.tsx');
    assert.match(header, /id="runner"/);
    assert.match(header, /className=\{`mast/);
    assert.match(header, /usePathname/);
    assert.match(header, /aria-current/);
    assert.match(header, /data-theme/);
    assert.match(header, /toggleTheme/);
  });

  it('exposes retail prices without internal budgets',()=>{
    const pricing = readText('src/lib/pricing.ts');
    assert.match(pricing, /starter:.*299/);
    assert.match(pricing, /pro:.*599/);
    assert.match(pricing, /pro_plus:.*899/);
    assert.match(pricing, /team:.*1900/);
    assert.doesNotMatch(pricing,/\$[0-9.]+ AI cap/);
  });

  it('All migrated SaaS, community, and legal pages exist', () => {
    const pages = [
      'src/app/page.tsx',
      'src/app/pricing/page.tsx',
      'src/app/login/page.tsx',
      'src/app/ref/[code]/page.tsx',
      'src/app/dashboard/page.tsx',
      'src/app/dashboard/profile/page.tsx',
      'src/app/dashboard/settings/billing/page.tsx',
      'src/app/checkout/page.tsx',
      'src/app/checkout/success/page.tsx',
      'src/app/checkout/cancel/page.tsx',
      'src/app/affiliate/page.tsx',
      'src/app/feedback/page.tsx',
      'src/app/compare/page.tsx',
      'src/app/changelog/page.tsx',
      'src/app/legal/privacy/page.tsx',
      'src/app/legal/terms/page.tsx',
      'src/app/legal/cookies/page.tsx',
      'src/app/legal/security/page.tsx',
    ];
    for (const p of pages) {
      assert.equal(fs.existsSync(path.join(root, p)), true, `Missing page: ${p}`);
    }
  });

  it('No massive 76MB legacy videos remain in public/', () => {
    for (const vid of ['public/review.mp4', 'public/autofix.mp4', 'public/plan.mp4']) {
      assert.equal(fs.existsSync(path.join(root, vid)), false, `Legacy bloated video still present: ${vid}`);
    }
  });

  it('Billing settings wires cancel buttons for both Razorpay and PayPal', () => {
    const billing = readText('src/app/dashboard/settings/billing/page.tsx');
    assert.match(billing, /\/api\/razorpay\/cancel-subscription/);
    assert.match(billing, /\/api\/paypal\/cancel-subscription/);
  });

  it('No raw secret literals or hardcoded DB URLs exist in src/', () => {
    const scanDirs = [path.join(root, 'src')];
    const badPatterns = [
      /postgres(ql)?:\/\/[^'"\s]+/i,
      /sk_live_[a-zA-Z0-9]+/,
      /rzp_live_[a-zA-Z0-9]+/,
      /ghp_[a-zA-Z0-9]{20,}/,
      /discord\.com\/api\/webhooks\/\d+/,
    ];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf8');
          for (const pat of badPatterns) {
            assert.doesNotMatch(content, pat, `Potential secret literal found in ${full}`);
          }
        }
      }
    };
    scanDirs.forEach(walk);
  });

  it('preserves login return redirects and UX flows across checkout, billing, pricing, affiliate, profile, and dashboard', () => {
    const checkout = readText('src/app/checkout/page.tsx');
    const checkoutSuccess = readText('src/app/checkout/success/page.tsx');
    const billing = readText('src/app/dashboard/settings/billing/page.tsx');
    const profile = readText('src/app/dashboard/profile/page.tsx');
    const affiliate = readText('src/app/affiliate/page.tsx');
    const login = readText('src/app/login/page.tsx');
    const header = readText('src/components/layout/SiteHeader.tsx');
    const pricing = readText('src/components/sections/PricingSection.tsx');
    const dashboard = readText('src/app/dashboard/page.tsx');
    const teams = readText('src/components/dashboard/TeamOrganizations.tsx');
    assert.match(checkout, /next=\$\{encodeURIComponent\(returnPath\)\}/);
    assert.match(checkoutSuccess, /res\.status === 401/);
    assert.match(checkoutSuccess, /\/login\?next=/);
    assert.match(billing, /\/login\?next=/);
    assert.match(billing, /res\.status === 401/);
    assert.match(profile, /\/login\?next=%2Fdashboard%2Fprofile/);
    assert.match(affiliate, /\/login\?next=%2Faffiliate/);
    assert.match(affiliate, /if \(authLoading \|\| !authenticated\)/);
    assert.doesNotMatch(affiliate, /router\.replace\('\/login'\)/);
    assert.doesNotMatch(affiliate, /<AppShell><p>\{notice\.text\}<\/p><\/AppShell>/);
    assert.match(header, /\/login\?next=/);
    assert.match(login, /isSafeRelativePath/);
    assert.match(login, /\/api\/auth\/github\?next=/);
    assert.match(login, /safeNext === '\/affiliate'/);
    assert.match(pricing, /useAuth\(/);
    assert.match(pricing, /Manage in Billing/);
    assert.match(dashboard, /role="tablist"/);
    assert.match(dashboard, /Quick Setup/);
    assert.match(dashboard, /if \(repoRes\.status === 401\) \{await signOut\(\); router\.replace\(getLoginUrl\(\)\);\}/);
    assert.match(teams, /Copy invite link/);
  });

  it('.gitignore properly excludes secrets, DB files, and caches', () => {
    const gi = readText('.gitignore');
    assert.match(gi, /\.env/);
    assert.match(gi, /dev\.db/);
    assert.match(gi, /__MACOSX/);
    assert.match(gi, /scratch\//);
    assert.match(gi, /\.next\//);
  });
});
