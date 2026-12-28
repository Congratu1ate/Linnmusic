import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

const requiredFiles = [
  'package.json',
  'pnpm-workspace.yaml',
  'eslint.config.mjs',
  'vitest.config.ts',
  'playwright.config.ts',
  'apps/desktop/package.json',
  'apps/desktop/electron-builder.yml',
  'apps/desktop/src/main/index.ts',
  'apps/desktop/src/main/window.ts',
  'apps/desktop/src/preload/index.ts',
  'apps/desktop/src/renderer/src/App.vue',
  'packages/shared/src/index.ts',
  'packages/search-engine/src/index.ts',
  'packages/player-core/src/index.ts',
  'packages/library/src/index.ts',
  'packages/database/src/index.ts',
  'packages/platform-adapters/adapter-contract/src/index.ts',
  'docs/ARCHITECTURE.md',
  'docs/REQUIREMENTS.md',
  'docs/API_SPEC.md',
  'docs/IPC_SPEC.md',
  'docs/DESIGN_SYSTEM.md',
  'docs/WINDOWS_DEV_SETUP.md',
  'docs/PLATFORM_CAPABILITY_MATRIX.md',
  'docs/DEEPSEEK_HARNESS_HANDOFF.md',
];

const missing = requiredFiles.filter((relPath) => !existsSync(resolve(root, relPath)));
if (missing.length > 0) {
  console.error('[verify-m0] Missing required files:', missing);
  process.exit(1);
}

const windowTs = readFileSync(resolve(root, 'apps/desktop/src/main/window.ts'), 'utf8');
if (
  !windowTs.includes('contextIsolation: true') &&
  !windowTs.includes('contextIsolation: SECURITY_BASELINE.contextIsolation')
) {
  console.error('[verify-m0] Electron contextIsolation security configuration missing.');
  process.exit(1);
}

console.log(`[verify-m0] Verified ${requiredFiles.length} core M0 files and security baseline.`);
