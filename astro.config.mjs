// @ts-check
import { satteri, satteriHeadingIdsPlugin } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import pagefind from 'astro-pagefind';
import { defineConfig, fontProviders } from 'astro/config';
import { sectionizeMdx } from './src/shared/markdown/sectionize.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://example.com',

  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'es'],
    routing: {
      prefixDefaultLocale: true,
    },
  },

  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: {
      themes: {
        light: 'github-light-default',
        dark: 'tokyo-night',
      },
      defaultColor: 'light-dark()',
      wrap: false,
    },
    processor: satteri({
      hastPlugins: [(context) => (context.sourceFormat === 'mdx' ? satteriHeadingIdsPlugin() : null), sectionizeMdx],
      features: {
        gfm: true,
        frontmatter: true,
        headingAttributes: true,
        smartPunctuation: true,
        directive: true,
        math: true,
      },
    }),
  },

  integrations: [mdx(), sitemap(), pagefind()],

  fonts: [
    {
      name: 'Host Grotesk',
      cssVariable: '--font-host-grotesk',
      provider: fontProviders.google(),
      display: 'swap',
      subsets: ['latin'],
      styles: ['normal'],
      weights: [300, 400, 500, 600],
      formats: ['woff2'],
      unicodeRange: ['U+0000-00FF'],
      fallbacks: ['sans-serif'],
    },
    {
      name: 'Inter',
      cssVariable: '--font-inter',
      provider: fontProviders.google(),
      display: 'swap',
      subsets: ['latin'],
      styles: ['normal'],
      weights: [400, 500],
      formats: ['woff2'],
      unicodeRange: ['U+0000-00FF'],
      fallbacks: ['monospace'],
    },
  ],

  experimental: {
    incrementalBuild: true,
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
