import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  root: resolve(import.meta.dirname, 'src/renderer'),
  base: './',
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src/renderer/src'),
      '@linnmusic/shared/ipc-channels': resolve(
        import.meta.dirname,
        '../../packages/shared/src/contracts/ipc-channels.ts',
      ),
      '@linnmusic/shared': resolve(import.meta.dirname, '../../packages/shared/src/index.ts'),
      '@linnmusic/player-core': resolve(
        import.meta.dirname,
        '../../packages/player-core/src/index.ts',
      ),
    },
  },
  build: {
    outDir: resolve(import.meta.dirname, 'dist/renderer'),
    emptyOutDir: true,
    sourcemap: true,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false,
  },
});
