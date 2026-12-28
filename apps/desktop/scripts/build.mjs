import { resolve } from 'node:path';
import { build } from 'vite';

const desktopRoot = resolve(import.meta.dirname, '..');

async function main() {
  await build({ configFile: resolve(desktopRoot, 'vite.config.ts') });
  await build({ configFile: resolve(desktopRoot, 'vite.preload.config.ts') });
  await build({ configFile: resolve(desktopRoot, 'vite.main.config.ts') });
}

main().catch((error) => {
  console.error('[build] Failed to build Linnmusic desktop:', error);
  process.exit(1);
});
