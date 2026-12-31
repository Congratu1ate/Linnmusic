import { app, Menu, Tray, type BrowserWindow } from 'electron';
import { resolveAppIconPath } from './app-icon';
import { closeToTrayController } from './close-to-tray';

let tray: Tray | null = null;

export function isTrayAvailable(): boolean {
  return tray !== null;
}

function showMainWindow(getMainWindow: () => BrowserWindow | null): void {
  const win = getMainWindow();
  if (!win || win.isDestroyed()) return;
  win.show();
  if (win.isMinimized()) win.restore();
  win.focus();
}

/**
 * Creates or destroys the system tray icon according to the persisted
 * minimizeToTray preference. A missing icon or an unsupported tray
 * environment is a safe no-op (the app keeps its normal window behavior).
 */
export function syncAppTray(enabled: boolean, getMainWindow: () => BrowserWindow | null): boolean {
  if (!enabled) {
    destroyAppTray();
    return false;
  }
  if (tray) return true;

  const iconPath = resolveAppIconPath({
    isPackaged: app.isPackaged,
    resourcesPath: process.resourcesPath,
    appPath: app.getAppPath(),
  });
  if (!iconPath) return false;

  try {
    const created = new Tray(iconPath);
    created.setToolTip('Linnmusic');
    const showWindow = (): void => showMainWindow(getMainWindow);
    created.setContextMenu(
      Menu.buildFromTemplate([
        { label: '显示 Linnmusic', click: showWindow },
        { type: 'separator' },
        {
          label: '退出',
          click: () => {
            // Bypass the close-to-tray interception so "Quit" really exits.
            closeToTrayController.requestForceQuit();
            app.quit();
          },
        },
      ]),
    );
    created.on('click', showWindow);
    tray = created;
    return true;
  } catch {
    tray = null;
    return false;
  }
}

export function destroyAppTray(): void {
  if (!tray) return;
  try {
    tray.destroy();
  } finally {
    tray = null;
  }
}
