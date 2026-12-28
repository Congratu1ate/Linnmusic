import { app, shell, type BrowserWindow } from 'electron';
import { errResult, IPC_CHANNELS, IPC_REQUEST_SCHEMAS, type SystemInfo } from '@linnmusic/shared';
import { credentialVault } from '../security/credential-vault';
import { registerValidatedIpcHandler, wrapSuccess } from '../security/ipc-guard';
import { validateExternalUrl } from '../security/url-guard';
import { applyWindowThemeOverlay, SECURITY_BASELINE } from '../window';

function normalizePlatform(rawPlatform: NodeJS.Platform): SystemInfo['platform'] {
  if (rawPlatform === 'win32' || rawPlatform === 'darwin' || rawPlatform === 'linux') {
    return rawPlatform;
  }
  return 'other';
}

export function registerSystemIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.SYSTEM_GET_INFO,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.SYSTEM_GET_INFO],
    async () => {
      const info: SystemInfo = {
        appName: app.getName(),
        appVersion: app.getVersion(),
        platform: normalizePlatform(process.platform),
        arch: process.arch,
        electronVersion: process.versions.electron ?? 'unknown',
        nodeVersion: process.versions.node ?? 'unknown',
        chromeVersion: process.versions.chrome ?? 'unknown',
        security: {
          contextIsolation: SECURITY_BASELINE.contextIsolation,
          nodeIntegration: SECURITY_BASELINE.nodeIntegration,
          sandbox: SECURITY_BASELINE.sandbox,
          safeStorageAvailable: await credentialVault.isAvailable(),
        },
      };
      return wrapSuccess(info);
    },
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.SYSTEM_OPEN_EXTERNAL,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.SYSTEM_OPEN_EXTERNAL],
    async (payload) => {
      const validation = validateExternalUrl(payload.url);
      if (!validation.valid) {
        return errResult('UNSAFE_EXTERNAL_URL', validation.reason);
      }
      await shell.openExternal(validation.url.toString());
      return wrapSuccess({ opened: true });
    },
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.SYSTEM_SET_TITLE_BAR_THEME,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.SYSTEM_SET_TITLE_BAR_THEME],
    async (payload) => {
      const win = getMainWindow();
      if (win && !win.isDestroyed()) {
        applyWindowThemeOverlay(win, payload.theme);
      }
      return wrapSuccess({ applied: Boolean(win) });
    },
  );
}
