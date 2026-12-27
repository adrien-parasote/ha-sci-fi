import { defineConfig } from 'vitest/config';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { version } = require('./package.json');

export default defineConfig({
  define: {
    __DEV__: true,          // test environment = dev mode (enables HMR guard)
    __VERSION__: JSON.stringify(version),
  },
  test: {
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts'],
    // Vitest's own rule under CI, everywhere: a stored snapshot entry that no test asserts, or a
    // snapshot not stored yet, fails the run. `vitest run -u` records or removes them.
    update: 'none',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.d.ts',
        // Pure data files — SVG icon maps, type definitions only, no logic
        'src/**/data/sf-weather-icons.ts',
        'src/**/data/sf-icons.ts',
        'src/types/ha.ts',
      ],
      thresholds: {
        lines: 80,
        branches: 75,
        functions: 80,
        statements: 80,
      },
      reportOnFailure: true,
    },
    typecheck: {
      tsconfig: './tsconfig.test.json',
    },
    // Use happy-dom for LitElement/DOM tests
    environmentMatchGlobs: [
      ['tests/utils/**', 'happy-dom'],
      ['tests/components/**', 'happy-dom'],
      ['tests/cards/**', 'happy-dom'],
      // dev/ workbench modules read document + localStorage at import time
      ['tests/dev/**', 'happy-dom'],
      ['tests/selectors/**', 'node'],
      ['tests/types/**', 'node'],
    ],
  },
});
