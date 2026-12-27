'use client';

import type { AuthUser } from '@/components/providers/AuthProvider';

export function computeUsagePercent(user: AuthUser): number {
  return Math.min(100, Math.max(0, user.usagePercent || 0));
}

export function UsageMeter({ user, compact = false }: { user: AuthUser; compact?: boolean }) {
  const pct = computeUsagePercent(user);
  const category = user.plan === 'free' ? 'reviews' : user.plan === 'starter' ? 'reviews and fixes' : 'operations';

  const isExhausted = pct >= 100 || (user.plan === 'free' && user.dailyReviews >= 5);
  const isLite = user.usageMode === 'lite';

  const statusLabel =
    pct >= 100
      ? 'Monthly limit reached'
      : isExhausted
        ? 'Daily limit reached'
        : user.usageMode === 'free_only'
          ? 'Standard queue'
          : isLite
            ? 'Lite mode'
            : 'Full speed';

  const barFill = isExhausted
    ? 'linear-gradient(90deg, #e11d48, #fb7185)'
    : isLite
      ? 'linear-gradient(90deg, #d97706, #f59e0b)'
      : 'linear-gradient(90deg, #b8dc14, #d9f747)';

  const badgeStyle = isExhausted
    ? { background: 'rgba(225, 29, 72, 0.12)', color: compact ? 'var(--red)' : '#be123c' }
    : isLite
      ? { background: 'rgba(217, 119, 6, 0.12)', color: compact ? 'var(--ink)' : '#b45309' }
      : compact
        ? { background: 'var(--wash)', color: 'var(--soft)' }
        : { background: 'rgba(48, 22, 49, 0.9)', color: '#d9f747' };

  return (
    <div style={compact ? { display: 'grid', gap: 8 } : { marginTop: 10 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          flexWrap: compact ? 'wrap' : undefined,
          gap: compact ? '6px 10px' : 10,
          marginBottom: compact ? 0 : 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span
            style={{
              fontFamily: 'Bricolage, sans-serif',
              fontSize: compact ? 22 : 26,
              fontWeight: 700,
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
              color: 'var(--ink)',
            }}
          >
            {pct}%
          </span>
          <span style={{ fontSize: 12, color: 'var(--soft)', fontWeight: 500 }}>
            {user.usageUsed}/{user.usageLimit} {category}
          </span>
        </div>

        <span
          className="app-badge"
          style={{
            ...badgeStyle,
            fontSize: 11,
            fontWeight: 600,
            padding: '3px 8px',
            borderRadius: 999,
            letterSpacing: '0.01em',
          }}
        >
          {statusLabel}
        </span>
      </div>

      {
        <small style={compact ? { order: 1, color: 'var(--soft)', fontSize: '.77rem', lineHeight: 1.5 } : undefined}>
          {user.prsReviewed} reviews, {user.fixes} fixes, merges or test requests, {user.plans} plans this period
          {user.plan === 'free' && <> · {user.dailyReviews}/5 reviews today · 3 shared fix requests and 3 plans per month</>}
          {user.plan === 'starter' && <> · 50 plans per month</>}
          {user.resetsAt && <> · Resets {new Date(user.resetsAt).toLocaleDateString()}</>}
        </small>
      }
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Monthly usage ${pct}%`}
        style={{
          position: 'relative',
          height: compact ? 7 : 10,
          width: '100%',
          borderRadius: 999,
          background: compact ? 'var(--wash)' : 'rgba(48, 22, 49, 0.12)',
          overflow: 'hidden',
          border: compact ? '1px solid var(--line)' : '1px solid rgba(48, 22, 49, 0.1)',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${compact ? pct : Math.max(pct, pct > 0 ? 4 : 0)}%`,
            borderRadius: 999,
            background: barFill,
            transition: 'width 600ms cubic-bezier(0.22, 1, 0.36, 1)',
            boxShadow: !compact && pct > 0 && !isExhausted && !isLite ? '0 0 12px rgba(217, 247, 71, 0.65)' : 'none',
          }}
        />
        {/* Subtle 25 / 50 / 75% tick dividers */}
        {!compact && [25, 50, 75].map((mark) => (
          <span
            key={mark}
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${mark}%`,
              width: 1,
              background: 'rgba(255, 255, 255, 0.45)',
              pointerEvents: 'none',
            }}
          />
        ))}
      </div>
    </div>
  );
}
