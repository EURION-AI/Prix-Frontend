import { NextRequest, NextResponse } from 'next/server';
import { mapCountryToRegion } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

/**
 * Edge Geo-IP region detection using Vercel's `x-vercel-ip-country` header.
 * Zero external API calls, zero latency, and cannot be overridden via URL query string.
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  const country = (process.env.VERCEL === '1' ? req.headers.get('x-vercel-ip-country')
    : process.env.PRIX_TRUST_CLOUDFLARE === 'true' ? req.headers.get('cf-ipcountry') : null) || '';
  const normalized = country.trim().toUpperCase();
  const hasGeo = /^[A-Z]{2}$/.test(normalized) && normalized !== 'XX' && normalized !== 'T1';

  return NextResponse.json(
    {
      country: hasGeo ? normalized : null,
      region: hasGeo ? mapCountryToRegion(normalized) : 'US',
      source: hasGeo ? 'geo' : 'fallback',
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
