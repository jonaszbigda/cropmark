import { defineConfig } from 'astro/config';
import lit from '@astrojs/lit';

export default defineConfig({
  site: 'https://cropmark.dev',
  integrations: [lit()],
  devToolbar: { enabled: false },
});
