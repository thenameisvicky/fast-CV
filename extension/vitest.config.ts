import path from 'node:path';
import { defineConfig } from 'vitest/config';

const local = (p: string) => path.resolve(import.meta.dirname, p);

export default defineConfig({
  resolve: {
    alias: {
      '@jumpjob/shared': local('../client/src/components/common/shared/index.ts'),
      zod: local('node_modules/zod'),
    },
  },
  test: { include: ['tests/**/*.test.ts'] },
});
