import { defineConfig } from 'wxt';

/**
 * Firefox add-on ID. The self-hosted (GitHub Releases) build is signed as a
 * separate, unlisted add-on, so CI can override the ID with B2BYE_GECKO_ID.
 */
const GECKO_ID = process.env.B2BYE_GECKO_ID ?? 'b2bye@maridor754.github.io';

export default defineConfig({
  srcDir: '.',
  entrypointsDir: 'entrypoints',
  imports: false,
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: '__MSG_extName__',
    short_name: 'B2Bye',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    homepage_url: 'https://github.com/maridor754/b2bye',
    permissions: ['storage'],
    action: {
      default_title: '__MSG_extName__',
    },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: GECKO_ID,
              strict_min_version: '140.0',
              data_collection_permissions: { required: ['none'] },
            },
            gecko_android: { strict_min_version: '142.0' },
          },
        }
      : {}),
  }),
  zip: {
    artifactTemplate: '{{name}}-{{version}}-{{browser}}.zip',
    sourcesTemplate: '{{name}}-{{version}}-sources.zip',
    // Reviewers get exactly what is needed to rebuild: no reports, artifacts or local env files.
    // Pinned toolchain files are dotfiles, which are left out unless listed.
    includeSources: ['.nvmrc', '.npmrc'],
    excludeSources: [
      'tests/live/**',
      '.github/**',
      'docs/**',
      'coverage/**',
      'dist/**',
      'store/**',
      'test-results/**',
      'playwright-report/**',
      'web-ext-artifacts/**',
      '.env*',
    ],
  },
});
