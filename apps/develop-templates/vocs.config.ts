import { defineNixcafeTheme } from 'shared-theme'
import { defineConfig } from 'vocs/config'

export default defineConfig({
  ...defineNixcafeTheme({
    title: 'templates',
    baseUrl: 'https://templates.nixcafe.org',
  }),
  description: 'Nix flake templates for development shells, system configurations, and secrets',
  renderStrategy: 'full-static',
  checkDeadlinks: 'warn',
  head: () => ({
    meta: {
      ogType: 'website',
      ogSiteName: 'nixcafe',
      twitterCard: 'summary_large_image',
      robots: 'index, follow',
      author: 'nixcafe',
      themeColor: '#0d0d0d',
    },
    link: [
      {
        rel: 'sitemap',
        type: 'application/xml',
        href: 'https://templates.nixcafe.org/sitemap.xml',
      },
    ],
    script: [
      {
        type: 'application/ld+json',
        textContent: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'SoftwareSourceCode',
              name: 'templates',
              description:
                'Nix flake templates for development shells, system configurations, and secrets',
              url: 'https://templates.nixcafe.org',
              codeRepository: 'https://github.com/nixcafe/develop-templates',
              programmingLanguage: 'Nix',
              applicationCategory: 'DeveloperApplication',
              license: 'CC0-1.0',
            },
            {
              '@type': 'WebSite',
              name: 'templates',
              url: 'https://templates.nixcafe.org',
              description: 'develop-templates documentation',
            },
          ],
        },
      },
    ],
  }),
  sidebar: [
    {
      text: 'Introduction',
      link: '/',
    },
    {
      text: 'Guide',
      collapsed: false,
      items: [
        { text: 'Quick Start', link: '/quick-start' },
        { text: 'Templates', link: '/templates' },
        { text: 'Contributing', link: '/contributing' },
      ],
    },
  ],
  editLink: {
    link: 'https://github.com/nixcafe/nixcafe-docs/edit/main/apps/develop-templates/src/pages/:path',
  },
})
