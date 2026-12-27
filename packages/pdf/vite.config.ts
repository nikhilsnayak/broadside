import { defineConfig } from 'vite-plus';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { isolate: false, testTimeout: 20_000 },
  pack: {
    entry: ['src/index.ts', 'src/kit/index.ts'],
    unbundle: true,
    platform: 'neutral',
    deps: { neverBundle: ['#yoga'] },
    sourcemap: true,
    dts: { sourcemap: true },
  },
});
