import type { Metadata, Viewport } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { SITE } from '@/lib/site';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: SITE.themeColorLight },
    { media: '(prefers-color-scheme: dark)', color: SITE.themeColorDark },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.title,
    template: SITE.titleTemplate,
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [...SITE.keywords],
  authors: [{ name: SITE.author, url: SITE.authorUrl }],
  creator: SITE.author,
  publisher: SITE.name,
  category: 'Developer Tools',
  alternates: {
    canonical: SITE.url,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: SITE.locale,
    url: SITE.url,
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.socialDescription,
    images: [
      {
        url: SITE.ogImage,
        secureUrl: SITE.ogImage,
        type: 'image/jpeg',
        width: 1200,
        height: 630,
        alt: SITE.ogAlt,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE.title,
    description: SITE.socialDescription,
    images: [
      {
        url: SITE.ogImage,
        alt: SITE.ogAlt,
      },
    ],
  },
  icons: {
    icon: [
      { url: '/assets/images/prix.svg?v=2', type: 'image/svg+xml' },
      { url: '/assets/images/favicon-32x32.png?v=2', sizes: '32x32', type: 'image/png' },
      { url: '/assets/images/favicon-16x16.png?v=2', sizes: '16x16', type: 'image/png' },
    ],
    shortcut: '/assets/images/favicon-32x32.png?v=2',
    apple: [{ url: '/assets/images/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: SITE.name,
    statusBarStyle: 'black-translucent',
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  other: {
    'msapplication-TileColor': SITE.brandColor,
  },
};

const PREPAINT_SCRIPT = `
(() => {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  try {
    if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
  } catch {}
  window.scrollTo(0, 0);
  document.documentElement.classList.add("booting");
  // Safety release if client scripts fail to initialize quickly
  setTimeout(() => document.documentElement.classList.remove("booting"), 2800);
  let theme;
  try { theme = localStorage.getItem("prix-theme"); } catch {}
  document.documentElement.dataset.theme = theme === "dark" || theme === "light" ? theme : "light";
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/assets/fonts/display.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/assets/fonts/geist.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_SCRIPT }} />
        <JsonLd />
      </head>
      <body id="top">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
