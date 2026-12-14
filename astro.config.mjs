// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.tahaimran.com',
  trailingSlash: 'always',
  // /apps/ has no page of its own; /testing/ was for the closed test before the apps went live.
  redirects: {
    '/apps/': '/#apps',
    '/testing/': '/#apps',
  },
  // The player page only makes sense with a shared link, so it stays out of search.
  integrations: [sitemap({ filter: (page) => page !== 'https://www.tahaimran.com/word-search/' })],
});
