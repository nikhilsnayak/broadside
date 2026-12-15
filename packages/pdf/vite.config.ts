import { defineConfig } from 'vite-plus';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  pack: {
    entry: ['src/index.ts', 'src/kit/index.ts'],
    unbundle: true,
    platform: 'neutral',
    sourcemap: true,
    dts: { sourcemap: true },
  },
});
