import { recommended as broadside } from '@broadside/oxlint-plugin/preset';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  staged: {
    '*': 'vp check --deny-warnings --fix',
  },
  fmt: {
    ignorePatterns: ['**/vendor/**', '**/workerd/yoga/**'],
    singleQuote: true,
    sortImports: true,
  },
  lint: {
    extends: [broadside],
    ignorePatterns: ['**/vendor/**', '**/workerd/yoga/**'],
    options: { typeAware: true, typeCheck: true, reportUnusedDisableDirectives: 'error' },
  },
  run: {
    cache: true,
  },
});
