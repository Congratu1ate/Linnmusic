import type { BrowserWindow } from 'electron';
import { registerLibraryIpcHandlers } from './library.ipc';
import { registerPlatformIpcHandlers } from './platform.ipc';
import { registerPlayerIpcHandlers } from './player.ipc';
import { registerSearchIpcHandlers } from './search.ipc';
import { registerSettingsIpcHandlers } from './settings.ipc';
import { registerSystemIpcHandlers } from './system.ipc';

export function registerAllIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  registerSystemIpcHandlers(getMainWindow);
  registerSettingsIpcHandlers(getMainWindow);
  registerPlatformIpcHandlers();
  registerSearchIpcHandlers();
  registerPlayerIpcHandlers();
  registerLibraryIpcHandlers(getMainWindow);
}
