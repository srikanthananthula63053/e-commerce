import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    testTimeout: 15000,
    // Integration tests share one Postgres test database — run them one file at a
    // time so they can't stomp on each other's rows.
    fileParallelism: false,
  },
});
