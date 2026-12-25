/**
 * Centralized SEO, Open Graph, and social sharing configuration for PRIX.
 * Replace the default placeholder Vercel URL via NEXT_PUBLIC_SITE_URL once deployed.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://prixai.xyz'
).replace(/\/+$/, '');

export const SITE = {
  name: 'PRIX',
  title: 'PRIX — AI code review for GitHub',
  titleTemplate: '%s | PRIX',
  shortTitle: 'PRIX',
  description:
    'Trace downstream changes and check suggested fixes in your GitHub pull requests with PRIX, an open-source AI code reviewer for GitHub Actions. Runs with Groq or OpenAI.',
  socialDescription:
    'Follow a pull request from its first diff to a checked suggestion. Run PRIX in GitHub Actions with Groq or OpenAI.',
  url: SITE_URL,
  locale: 'en_US',
  themeColorLight: '#FCFAFF',
  themeColorDark: '#0A0A0D',
  brandColor: '#30152F',
  accentColor: '#D9F747',
  author: 'Rachit Tiwari',
  authorUrl: 'https://github.com/Rachit-Tiwari-7',
  repoUrl: 'https://github.com/Rachit-Tiwari-7/PRIX',
  landingRepoUrl: 'https://github.com/Mausam5055/prix-landing-page',
  ogImage: `${SITE_URL}/assets/images/og-banner.jpg?v=2`,
  ogSquare: `${SITE_URL}/assets/images/og-square.jpg`,
  ogAlt: 'PRIX — Trace the change. AI code review for GitHub Actions over a sunset waterfront skyline.',
  keywords: [
    'PRIX',
    'AI code review',
    'GitHub Actions',
    'pull request review',
    'automated code review',
    'open source code reviewer',
    'Groq',
    'OpenAI',
    'MCP',
    'Model Context Protocol',
    'developer tools',
    'static analysis',
    'remedy pull request',
    'TypeScript',
    'Python',
    'Go',
  ],
} as const;
