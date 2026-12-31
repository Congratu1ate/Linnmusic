import { resolve } from 'node:path';
import { app, BrowserWindow, session } from 'electron';
import type { ThemeMode } from '@linnmusic/shared';
import { resolveAppIconPath } from './app-icon';
import { isTrustedRendererUrl } from './security/url-guard';
import {
  DEFAULT_WINDOW_STATE,
  MIN_WINDOW_HEIGHT,
  MIN_WINDOW_WIDTH,
  type WindowState,
} from './window-state';

export const SECURITY_BASELINE = {
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
} as const;

let cspConfigured = false;

function getWindowIconPath(): string | undefined {
  return resolveAppIconPath({
    isPackaged: app.isPackaged,
    resourcesPath: process.resourcesPath,
    appPath: app.getAppPath(),
  });
}

export function getTitleBarOverlayOptions(theme: ThemeMode): Electron.TitleBarOverlayOptions {
  if (theme === 'light') {
    return {
      color: '#f5f6fa',
      symbolColor: '#1a1d28',
      height: 44,
    };
  }
  return {
    color: '#0e1017',
    symbolColor: '#e8eaf2',
    height: 44,
  };
}

export function applyWindowThemeOverlay(window: BrowserWindow, theme: ThemeMode): void {
  if (process.platform === 'win32' && typeof window.setTitleBarOverlay === 'function') {
    window.setTitleBarOverlay(getTitleBarOverlayOptions(theme));
  }
}

export function configureSessionSecurity(devServerUrl?: string): void {
  if (cspConfigured) {
    return;
  }
  cspConfigured = true;

  const defaultSession = session.defaultSession;

  defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  defaultSession.webRequest.onHeadersReceived((details, callback) => {
    let cspValue: string;
    if (devServerUrl) {
      const origin = new URL(devServerUrl).origin;
      const wsOrigin = origin.replace(/^http/, 'ws');
      cspValue = [
        `default-src 'self' ${origin}`,
        `script-src 'self' ${origin} 'unsafe-inline'`,
        `style-src 'self' ${origin} 'unsafe-inline'`,
        `img-src 'self' data: https: ${origin}`,
        `font-src 'self' data: ${origin}`,
        `connect-src 'self' ${origin} ${wsOrigin}`,
        // Local files the user picked via the native dialog (M1 playback).
        `media-src 'self' file: blob: ${origin}`,
      ].join('; ');
    } else {
      cspValue = [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "media-src 'self' file: blob:",
      ].join('; ');
    }

    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [cspValue],
      },
    });
  });
}

export async function createMainWindow(
  initialTheme: ThemeMode = 'dark',
  windowState: WindowState = DEFAULT_WINDOW_STATE,
): Promise<BrowserWindow> {
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  configureSessionSecurity(devServerUrl);

  const preloadPath = resolve(__dirname, '../preload/index.cjs');
  const iconPath = getWindowIconPath();
  const isWin = process.platform === 'win32';
  const isMac = process.platform === 'darwin';

  const mainWindow = new BrowserWindow({
    ...(windowState.x !== undefined && windowState.y !== undefined
      ? { x: windowState.x, y: windowState.y }
      : {}),
    width: windowState.width,
    height: windowState.height,
    minWidth: MIN_WINDOW_WIDTH,
    minHeight: MIN_WINDOW_HEIGHT,
    show: false,
    backgroundColor: initialTheme === 'light' ? '#f5f6fa' : '#0b0d13',
    title: 'Linnmusic',
    ...(iconPath ? { icon: iconPath } : {}),
    ...(isWin
      ? {
          titleBarStyle: 'hidden' as const,
          titleBarOverlay: getTitleBarOverlayOptions(initialTheme),
        }
      : isMac
        ? {
            titleBarStyle: 'hiddenInset' as const,
          }
        : {}),
    webPreferences: {
      preload: preloadPath,
      contextIsolation: SECURITY_BASELINE.contextIsolation,
      nodeIntegration: SECURITY_BASELINE.nodeIntegration,
      sandbox: SECURITY_BASELINE.sandbox,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isTrustedRendererUrl(targetUrl, devServerUrl)) {
      event.preventDefault();
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (windowState.isMaximized) {
      mainWindow.maximize();
    }
    mainWindow.show();
  });

  if (devServerUrl) {
    await mainWindow.loadURL(devServerUrl);
  } else {
    const rendererHtml = resolve(app.getAppPath(), 'dist/renderer/index.html');
    await mainWindow.loadFile(rendererHtml);
  }

  return mainWindow;
}
