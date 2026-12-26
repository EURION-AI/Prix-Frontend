'use client';

import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';

export default function ReferralRedirectPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const router = useRouter();

  useEffect(() => {
    const safeCode = encodeURIComponent(String(code || '').trim().slice(0, 32));
    if (!safeCode) {
      router.replace('/');
      return;
    }
    fetch(`/api/affiliate/click?code=${safeCode}`, { credentials: 'include' })
      .catch(() => {
        // non-fatal
      })
      .finally(() => {
        router.replace(`/?ref=${safeCode}`);
      });
  }, [code, router]);

  return (
    <AppShell>
      <div className="wrap app-center">
        <div className="app-auth-card">
          <span className="app-eyebrow" style={{ justifyContent: 'center' }}>
            Referral Link
          </span>
          <h1 className="app-title" style={{ fontSize: '1.7rem' }}>
            Applying your invite…
          </h1>
          <p className="app-subtitle" style={{ marginTop: 10 }}>
            Redirecting you to PRIX AI.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
