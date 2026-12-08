import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    entry: ['src/index.ts', 'src/kit/index.ts'],
    unbundle: true,
    platform: 'neutral',
    sourcemap: true,
    dts: { sourcemap: true },
  },
});
