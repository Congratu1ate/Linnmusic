import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { build, createServer } from 'vite';

const require = createRequire(import.meta.url);
const electronBinary = require('electron');
const desktopRoot = resolve(import.meta.dirname, '..');

let electronChild = null;
let isShuttingDown = false;

function startElectron(devServerUrl) {
  if (electronChild) {
    electronChild.removeAllListeners('exit');
    electronChild.kill();
    electronChild = null;
  }

  const env = { ...process.env, VITE_DEV_SERVER_URL: devServerUrl };
  delete env.ELECTRON_RUN_AS_NODE;

  electronChild = spawn(electronBinary, [desktopRoot], {
    cwd: desktopRoot,
    env,
    stdio: 'inherit',
  });

  electronChild.on('exit', (code) => {
    if (!isShuttingDown) {
      isShuttingDown = true;
      process.exit(code ?? 0);
    }
  });
}

function buildWatch(configFile, onBundle) {
  let initialResolved = false;
  return new Promise((resolveReady, rejectReady) => {
    build({
      configFile,
      build: {
        watch: {},
      },
      plugins: [
        {
          name: 'linnmusic-watch-notify',
          closeBundle() {
            if (!initialResolved) {
              initialResolved = true;
              resolveReady();
            } else {
              onBundle();
            }
          },
        },
      ],
    }).catch((error) => {
      if (!initialResolved) {
        rejectReady(error);
      } else {
        console.error(`[dev] Watch build error (${configFile}):`, error);
      }
    });
  });
}

async function main() {
  const server = await createServer({
    configFile: resolve(desktopRoot, 'vite.config.ts'),
  });
  await server.listen();
  const devServerUrl = server.resolvedUrls?.local?.[0] ?? 'http://127.0.0.1:5173/';

  await buildWatch(resolve(desktopRoot, 'vite.preload.config.ts'), () => {
    console.log('[dev] Preload rebuilt, restarting Electron...');
    startElectron(devServerUrl);
  });

  await buildWatch(resolve(desktopRoot, 'vite.main.config.ts'), () => {
    console.log('[dev] Main rebuilt, restarting Electron...');
    startElectron(devServerUrl);
  });

  startElectron(devServerUrl);

  const shutdown = async () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    if (electronChild) {
      electronChild.kill();
    }
    await server.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('[dev] Failed to start dev environment:', error);
  process.exit(1);
});
