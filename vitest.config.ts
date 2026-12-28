import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

const require = createRequire(import.meta.url);
const desktopRoot = resolve(import.meta.dirname, 'apps/desktop');
const desktopPiniaDir = dirname(require.resolve('pinia/package.json', { paths: [desktopRoot] }));
const desktopVueDir = dirname(require.resolve('vue/package.json', { paths: [desktopRoot] }));

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'apps/desktop/src/renderer/src'),
      vue: desktopVueDir,
      pinia: desktopPiniaDir,
      '@linnmusic/shared/ipc-channels': resolve(
        import.meta.dirname,
        'packages/shared/src/contracts/ipc-channels.ts',
      ),
      '@linnmusic/shared': resolve(import.meta.dirname, 'packages/shared/src/index.ts'),
      '@linnmusic/adapter-contract': resolve(
        import.meta.dirname,
        'packages/platform-adapters/adapter-contract/src/index.ts',
      ),
      '@linnmusic/adapter-spotify': resolve(
        import.meta.dirname,
        'packages/platform-adapters/spotify/src/index.ts',
      ),
      '@linnmusic/adapter-apple-music': resolve(
        import.meta.dirname,
        'packages/platform-adapters/apple-music/src/index.ts',
      ),
      '@linnmusic/adapter-qq-music': resolve(
        import.meta.dirname,
        'packages/platform-adapters/qq-music/src/index.ts',
      ),
      '@linnmusic/adapter-netease': resolve(
        import.meta.dirname,
        'packages/platform-adapters/netease/src/index.ts',
      ),
      '@linnmusic/adapter-kugou': resolve(
        import.meta.dirname,
        'packages/platform-adapters/kugou/src/index.ts',
      ),
      '@linnmusic/search-engine': resolve(
        import.meta.dirname,
        'packages/search-engine/src/index.ts',
      ),
      '@linnmusic/player-core': resolve(import.meta.dirname, 'packages/player-core/src/index.ts'),
      '@linnmusic/library': resolve(import.meta.dirname, 'packages/library/src/index.ts'),
      '@linnmusic/database': resolve(import.meta.dirname, 'packages/database/src/index.ts'),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    globals: false,
  },
});
