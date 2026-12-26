import { SITE } from '@/lib/site';

/**
 * Valid Schema.org structured data (@graph) for Google, Bing, and rich search results.
 * Contains zero invented user counts, ratings, or testimonials.
 */
const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE.url}/#website`,
      url: SITE.url,
      name: SITE.name,
      description: SITE.description,
      inLanguage: 'en-US',
      publisher: { '@id': `${SITE.url}/#organization` },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE.url}/#organization`,
      name: SITE.name,
      url: SITE.url,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE.url}/assets/images/icon-512.png`,
        width: 512,
        height: 512,
      },
      sameAs: [SITE.repoUrl, SITE.landingRepoUrl, SITE.authorUrl],
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE.url}/#software`,
      name: 'PRIX',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'GitHub Actions (Linux, Ubuntu)',
      description: SITE.description,
      url: SITE.url,
      downloadUrl: SITE.repoUrl,
      image: SITE.ogImage,
      author: {
        '@type': 'Person',
        name: SITE.author,
        url: SITE.authorUrl,
      },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE.url}/#faq`,
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Where should I store my API key?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Create a GitHub Actions secret named AI_API_KEY. The workflow reads it at runtime.',
          },
        },
        {
          '@type': 'Question',
          name: 'Which model providers does PRIX support?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'PRIX works with OpenAI-compatible endpoints such as Groq and OpenAI via api_base_url, light_model, and heavy_model inputs.',
          },
        },
        {
          '@type': 'Question',
          name: 'Does PRIX automatically merge suggested fixes?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Enable create_remedy_pr to collect checked suggestions on a separate pull request so your team decides what to merge.',
          },
        },
      ],
    },
  ],
};

export function JsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
    />
  );
}
