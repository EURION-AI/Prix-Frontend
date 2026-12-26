import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.title,
    short_name: SITE.shortTitle,
    description: SITE.socialDescription,
    start_url: '/',
    display: 'standalone',
    background_color: SITE.themeColorLight,
    theme_color: SITE.brandColor,
    icons: [
      {
        src: '/assets/images/prix.svg?v=2',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/assets/images/icon-192.png?v=2',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/assets/images/icon-512.png?v=2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
