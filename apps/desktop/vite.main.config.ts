import { builtinModules } from 'node:module';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const nodeExternals = [
  'electron',
  'node:sqlite',
  ...builtinModules,
  ...builtinModules.map((mod) => `node:${mod}`),
];

export default defineConfig({
  resolve: {
    // The main process is a Node runtime, not a browser. Vite defaults to
    // browser conditions for non-SSR builds, which would resolve packages
    // like `music-metadata` to their browser entry (`lib/core.js`, whose
    // `parseFile` always throws) instead of the Node entry (`lib/index.js`).
    conditions: ['node', 'module', 'import', 'default', 'development|production'],
    alias: {
      '@linnmusic/adapter-spotify': resolve(
        import.meta.dirname,
        '../../packages/platform-adapters/spotify/src/index.ts',
      ),
      '@linnmusic/adapter-contract': resolve(
        import.meta.dirname,
        '../../packages/platform-adapters/adapter-contract/src/index.ts',
      ),
      '@linnmusic/shared/ipc-channels': resolve(
        import.meta.dirname,
        '../../packages/shared/src/contracts/ipc-channels.ts',
      ),
      '@linnmusic/shared': resolve(import.meta.dirname, '../../packages/shared/src/index.ts'),
      '@linnmusic/search-engine': resolve(
        import.meta.dirname,
        '../../packages/search-engine/src/index.ts',
      ),
      '@linnmusic/library': resolve(import.meta.dirname, '../../packages/library/src/index.ts'),
      '@linnmusic/database': resolve(import.meta.dirname, '../../packages/database/src/index.ts'),
    },
  },
  build: {
    outDir: resolve(import.meta.dirname, 'dist-electron/main'),
    emptyOutDir: true,
    sourcemap: true,
    target: 'node24',
    lib: {
      entry: resolve(import.meta.dirname, 'src/main/index.ts'),
      formats: ['cjs'],
      fileName: () => 'index.cjs',
    },
    rollupOptions: {
      external: nodeExternals,
      output: {
        entryFileNames: 'index.cjs',
      },
    },
  },
});
