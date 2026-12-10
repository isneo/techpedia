import { defineConfig } from 'astro/config';

// Project page: site is https://<user>.github.io and base is /<repo>.
export default defineConfig({
  site: 'https://isneo.github.io',
  base: '/techpedia',
  trailingSlash: 'always',
  markdown: {
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
});
