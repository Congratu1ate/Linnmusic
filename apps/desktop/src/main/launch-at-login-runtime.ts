import { app } from 'electron';
import { decideLaunchAtLogin } from './launch-at-login';

/**
 * Applies the launchAtLogin preference to the OS login item in packaged builds.
 * In development it only logs, so local runs never modify real startup items.
 */
export function applyLaunchAtLoginPreference(launchAtLogin: boolean): void {
  const decision = decideLaunchAtLogin({ isPackaged: app.isPackaged, launchAtLogin });
  if (decision.action === 'skip') {
    console.info(
      `[launch-at-login] skipped in development (openAtLogin=${String(decision.openAtLogin)})`,
    );
    return;
  }
  try {
    app.setLoginItemSettings({ openAtLogin: decision.openAtLogin });
  } catch (error) {
    console.warn(
      `[launch-at-login] failed to update login item: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}
