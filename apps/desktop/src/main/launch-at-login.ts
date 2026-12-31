export interface LaunchAtLoginInput {
  /** Electron's app.isPackaged: development builds must not touch OS startup items. */
  readonly isPackaged: boolean;
  readonly launchAtLogin: boolean;
}

export type LaunchAtLoginDecision =
  | { readonly action: 'apply'; readonly openAtLogin: boolean }
  | {
      readonly action: 'skip';
      readonly reason: 'development';
      readonly openAtLogin: boolean;
    };

/**
 * Pure decision for applying the launchAtLogin preference. Packaged builds
 * apply the OS login item setting (true or false); development builds skip it
 * entirely so local runs never modify the machine's real startup items.
 */
export function decideLaunchAtLogin(input: LaunchAtLoginInput): LaunchAtLoginDecision {
  if (!input.isPackaged) {
    return { action: 'skip', reason: 'development', openAtLogin: input.launchAtLogin };
  }
  return { action: 'apply', openAtLogin: input.launchAtLogin };
}
