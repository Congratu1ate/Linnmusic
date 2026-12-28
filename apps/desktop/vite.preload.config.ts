import { builtinModules } from 'node:module';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const nodeExternals = [
  'electron',
  ...builtinModules,
  ...builtinModules.map((mod) => `node:${mod}`),
];

export default defineConfig({
  resolve: {
    alias: {
      '@linnmusic/shared/ipc-channels': resolve(
        import.meta.dirname,
        '../../packages/shared/src/contracts/ipc-channels.ts',
      ),
      '@linnmusic/shared': resolve(import.meta.dirname, '../../packages/shared/src/index.ts'),
    },
  },
  build: {
    outDir: resolve(import.meta.dirname, 'dist-electron/preload'),
    emptyOutDir: true,
    sourcemap: true,
    target: 'node22',
    lib: {
      entry: resolve(import.meta.dirname, 'src/preload/index.ts'),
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
