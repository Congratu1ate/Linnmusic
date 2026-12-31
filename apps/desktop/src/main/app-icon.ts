import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export interface AppIconPathOptions {
  readonly isPackaged: boolean;
  readonly resourcesPath: string;
  readonly appPath: string;
  /** Injectable existence check used by unit tests. */
  readonly fileExists?: (path: string) => boolean;
}

/**
 * Resolve the application icon PNG used by BrowserWindow and Tray:
 * - packaged: resources/icon.png (copied via electron-builder extraResources)
 * - dev/e2e: <appPath>/build/icon.png
 * Falls back to the other candidate; returns undefined when no icon is
 * available (or the existence check throws) so callers can safely omit it.
 */
export function resolveAppIconPath(options: AppIconPathOptions): string | undefined {
  const check = options.fileExists ?? existsSync;
  const packagedIcon = resolve(options.resourcesPath, 'icon.png');
  const devIcon = resolve(options.appPath, 'build', 'icon.png');
  const candidates = options.isPackaged ? [packagedIcon, devIcon] : [devIcon, packagedIcon];
  for (const candidate of candidates) {
    try {
      if (check(candidate)) return candidate;
    } catch {
      // Treat lookup failures as "icon not available".
    }
  }
  return undefined;
}
