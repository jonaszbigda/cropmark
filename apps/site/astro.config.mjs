import { defineConfig } from 'astro/config';
import lit from '@astrojs/lit';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://cropmark.dev',
  integrations: [lit(), sitemap()],
  devToolbar: { enabled: false },
});
