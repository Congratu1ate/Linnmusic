import type { BrowserWindow } from 'electron';
import { IPC_CHANNELS, IPC_REQUEST_SCHEMAS } from '@linnmusic/shared';
import { registerValidatedIpcHandler, wrapSuccess } from '../security/ipc-guard';
import { applyLaunchAtLoginPreference } from '../launch-at-login-runtime';
import { settingsService } from '../services/settings.service';
import { syncAppTray } from '../tray';
import { applyWindowThemeOverlay } from '../window';

export function registerSettingsIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.SETTINGS_GET,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.SETTINGS_GET],
    async () => {
      const settings = await settingsService.getSettings();
      return wrapSuccess(settings);
    },
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.SETTINGS_UPDATE,
    IPC_REQUEST_SCHEMAS[IPC_CHANNELS.SETTINGS_UPDATE],
    async (patch) => {
      const updated = await settingsService.updateSettings(patch);
      if (patch.theme) {
        const win = getMainWindow();
        if (win && !win.isDestroyed()) {
          applyWindowThemeOverlay(win, updated.theme);
        }
      }
      if (patch.minimizeToTray !== undefined) {
        syncAppTray(updated.minimizeToTray, getMainWindow);
      }
      if (patch.launchAtLogin !== undefined) {
        applyLaunchAtLoginPreference(updated.launchAtLogin);
      }
      return wrapSuccess(updated);
    },
  );
}
