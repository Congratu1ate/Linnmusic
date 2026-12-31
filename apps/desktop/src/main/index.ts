import { app, BrowserWindow } from 'electron';
import { closeToTrayController } from './close-to-tray';
import { registerGlobalShortcuts, unregisterGlobalShortcuts } from './global-shortcuts-runtime';
import { registerAllIpcHandlers } from './ipc';
import { applyLaunchAtLoginPreference } from './launch-at-login-runtime';
import { planSecondInstanceActivation } from './second-instance';
import { closeDatabase, getDatabase } from './services/database.service';
import { settingsService } from './services/settings.service';
import { destroyAppTray, isTrayAvailable, syncAppTray } from './tray';
import { createMainWindow } from './window';
import { windowStateService } from './window-state-service';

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

function attachCloseToTray(window: BrowserWindow): void {
  window.on('close', (event) => {
    const action = closeToTrayController.decide({
      minimizeToTray: settingsService.getCurrentSettings().minimizeToTray,
      trayAvailable: isTrayAvailable(),
    });
    if (action === 'hide-to-tray') {
      event.preventDefault();
      window.hide();
    }
  });
}

/** Brings the existing main window to the front when a second instance starts. */
function handleSecondInstance(): void {
  const window = getMainWindow();
  if (!window) return;
  const actions = planSecondInstanceActivation({
    exists: true,
    isDestroyed: window.isDestroyed(),
    isMinimized: window.isMinimized(),
    isVisible: window.isVisible(),
  });
  for (const action of actions) {
    if (action === 'restore') {
      window.restore();
    } else if (action === 'show') {
      window.show();
    } else {
      window.focus();
    }
  }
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
    handleSecondInstance();
  });

  await app.whenReady();

  getDatabase(); // open + migrate embedded SQLite in userData
  registerAllIpcHandlers(getMainWindow);

  const settings = await settingsService.load();
  applyLaunchAtLoginPreference(settings.launchAtLogin);
  const windowState = windowStateService.load();
  mainWindow = await createMainWindow(settings.theme, windowState);
  syncAppTray(settings.minimizeToTray, getMainWindow);
  attachMinimizeToTray(mainWindow);
  attachCloseToTray(mainWindow);
  windowStateService.track(mainWindow);
  registerGlobalShortcuts(getMainWindow);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void settingsService.load().then((current) =>
        createMainWindow(current.theme, windowStateService.getState()).then((win) => {
          mainWindow = win;
          syncAppTray(current.minimizeToTray, getMainWindow);
          attachMinimizeToTray(win);
          attachCloseToTray(win);
          windowStateService.track(win);
          win.on('closed', () => {
            mainWindow = null;
          });
        }),
      );
    }
  });

  app.on('before-quit', () => {
    // Any application quit (including the tray menu "Quit" and OS shutdown)
    // must not be intercepted by the close-to-tray handler.
    closeToTrayController.requestForceQuit();
    windowStateService.flush();
    closeDatabase();
    destroyAppTray();
  });

  app.on('will-quit', () => {
    unregisterGlobalShortcuts();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

void bootstrap();
