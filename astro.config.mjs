// @ts-check
import { existsSync } from 'node:fs';
import { defineConfig, envField } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';

// Files Ron drops into public/. Checked at build time so the page never links to a missing file:
// without the photo it falls back to the old portrait; without the PDF the résumé link is hidden.
/** @param {string} f */
const has = (f) => existsSync(new URL(`./public/${f}`, import.meta.url));

// Every page is prerendered to static HTML. Only /api/* and the /work/* redirects to get2.one
// run on the server (prerender = false).
// `site` is the production URL: canonical, OG and sitemap depend on it.
export default defineConfig({
  site: 'https://portfolio.get2.one',
  adapter: vercel(),
  integrations: [sitemap({ filter: (page) => !page.includes('/api/') })],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'auto' },
  vite: {
    define: {
      __HAS_PORTRAIT__: JSON.stringify(has('ron-portrait.jpg')),
      __HAS_RESUME__: JSON.stringify(has('ron-scott-resume.pdf')),
    },
  },
  env: {
    schema: {
      // Read at runtime from the environment (.env locally, Vercel project env vars in production).
      // Never inlined into the build. All optional: without them the chat still works.
      ANTHROPIC_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Message form (/api/contact), sent through Resend. The sender's domain must be verified there.
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_FROM: envField.string({ context: 'server', access: 'secret', default: 'Ron Scott portfolio <portfolio@send.get2studio.com>' }),
      CONTACT_TO: envField.string({ context: 'server', access: 'secret', optional: true }),
      VERCEL_ENV: envField.string({ context: 'server', access: 'secret', optional: true }), // set by Vercel
      // Upstash Redis for the shared rate limiter. The Vercel Upstash integration sets the KV_* pair;
      // a direct Upstash database gives the UPSTASH_* pair. Either works.
      UPSTASH_REDIS_REST_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      UPSTASH_REDIS_REST_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      KV_REST_API_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      KV_REST_API_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
});
