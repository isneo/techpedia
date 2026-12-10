import { defineConfig } from 'astro/config';

// TODO(user): replace YOUR_GITHUB_USER and REPO_NAME once the GitHub repo exists.
// For a project page the site is https://<user>.github.io and base is /<repo>/.
export default defineConfig({
  site: 'https://YOUR_GITHUB_USER.github.io',
  base: '/REPO_NAME',
  trailingSlash: 'always',
  markdown: {
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
});
