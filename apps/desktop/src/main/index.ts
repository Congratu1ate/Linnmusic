import { app, BrowserWindow } from 'electron';
import { registerAllIpcHandlers } from './ipc';
import { closeDatabase, getDatabase } from './services/database.service';
import { settingsService } from './services/settings.service';
import { destroyAppTray, isTrayAvailable, syncAppTray } from './tray';
import { createMainWindow } from './window';

let mainWindow: BrowserWindow | null = null;

function getMainWindow(): BrowserWindow | null {
  return mainWindow;
}

function attachMinimizeToTray(window: BrowserWindow): void {
  window.on('minimize', () => {
    void settingsService.getSettings().then((current) => {
      if (current.minimizeToTray && isTrayAvailable() && !window.isDestroyed()) {
        window.hide();
      }
    });
  });
}

async function bootstrap(): Promise<void> {
  // Ensure consistent AppUserModelId on Windows 10/11 for notifications & taskbar grouping
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.linnmusic.desktop');
  }

  const singleInstanceLock = app.requestSingleInstanceLock();
  if (!singleInstanceLock) {
    app.quit();
    return;
  }

  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
    }
  });

  await app.whenReady();

  getDatabase(); // open + migrate embedded SQLite in userData
  registerAllIpcHandlers(getMainWindow);

  const settings = await settingsService.load();
  mainWindow = await createMainWindow(settings.theme);
  syncAppTray(settings.minimizeToTray, getMainWindow);
  attachMinimizeToTray(mainWindow);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void settingsService.load().then((current) =>
        createMainWindow(current.theme).then((win) => {
          mainWindow = win;
          syncAppTray(current.minimizeToTray, getMainWindow);
          attachMinimizeToTray(win);
          win.on('closed', () => {
            mainWindow = null;
          });
        }),
      );
    }
  });

  app.on('before-quit', () => {
    closeDatabase();
    destroyAppTray();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

void bootstrap();
