import { globalShortcut, type BrowserWindow } from 'electron';
import { IPC_EVENTS, type GlobalShortcutAction } from '@linnmusic/shared';
import {
  registerGlobalShortcutSet,
  type GlobalShortcutRegistrationResult,
} from './global-shortcuts';

function sendShortcutAction(
  getMainWindow: () => BrowserWindow | null,
  action: GlobalShortcutAction,
): void {
  const window = getMainWindow();
  if (!window || window.isDestroyed()) return;
  try {
    window.webContents.send(IPC_EVENTS.PLAYER_GLOBAL_SHORTCUT, { action });
  } catch (error) {
    console.warn(
      `[global-shortcuts] failed to deliver "${action}": ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}

/**
 * Registers the media-key global shortcuts. Registration happens after
 * app.whenReady(); any shortcut that fails to register is logged and skipped,
 * while the rest of the app keeps working normally.
 */
export function registerGlobalShortcuts(
  getMainWindow: () => BrowserWindow | null,
): GlobalShortcutRegistrationResult[] {
  const results = registerGlobalShortcutSet(globalShortcut, (action) =>
    sendShortcutAction(getMainWindow, action),
  );
  for (const result of results) {
    if (!result.registered) {
      console.warn(
        `[global-shortcuts] failed to register "${result.action}" (${result.accelerator}); continuing without it.`,
      );
    }
  }
  return results;
}

/** Releases all global shortcuts; called from the app's will-quit handler. */
export function unregisterGlobalShortcuts(): void {
  try {
    globalShortcut.unregisterAll();
  } catch (error) {
    console.warn(
      `[global-shortcuts] failed to unregister shortcuts: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}
