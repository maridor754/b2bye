import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

export default defineConfig({
  plugins: [WxtVitest()],
  test: {
    globals: true,
    environment: 'happy-dom',
    include: ['tests/unit/**/*.test.ts'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts', 'entrypoints/**/*.ts'],
      // Type-only modules have no runtime code to cover.
      exclude: ['src/core/types.ts', 'src/core/sources/list-source.ts'],
      reporter: ['text', 'html', 'json-summary', 'lcov'],
      // Dependabot PRs auto-merge only when CI is green, so every line and branch must be tested.
      thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
    },
  },
});
