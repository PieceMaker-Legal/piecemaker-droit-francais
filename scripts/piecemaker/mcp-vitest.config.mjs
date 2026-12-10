import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root,
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('../../server', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['server/modules/piecemaker-mcp/tests/**/*.vitest.ts'],
    setupFiles: [],
    restoreMocks: true,
  },
});
