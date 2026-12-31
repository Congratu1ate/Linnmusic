import type { GlobalShortcutAction } from '@linnmusic/shared';

export interface GlobalShortcutDefinition {
  readonly action: GlobalShortcutAction;
  readonly accelerator: string;
}

/** Media keys for the three transport actions. */
export const GLOBAL_SHORTCUT_DEFINITIONS: readonly GlobalShortcutDefinition[] = [
  { action: 'play-pause', accelerator: 'MediaPlayPause' },
  { action: 'previous', accelerator: 'MediaPreviousTrack' },
  { action: 'next', accelerator: 'MediaNextTrack' },
];

export interface GlobalShortcutRegistrar {
  register(accelerator: string, callback: () => void): boolean;
}

export interface GlobalShortcutRegistrationResult extends GlobalShortcutDefinition {
  readonly registered: boolean;
}

/**
 * Registers each shortcut independently and never lets one failure block the
 * others (or crash the app). A registration that returns false or throws is
 * reported as registered: false so callers can log it and continue running.
 */
export function registerGlobalShortcutSet(
  registrar: GlobalShortcutRegistrar,
  onAction: (action: GlobalShortcutAction) => void,
  definitions: readonly GlobalShortcutDefinition[] = GLOBAL_SHORTCUT_DEFINITIONS,
): GlobalShortcutRegistrationResult[] {
  return definitions.map((definition) => {
    try {
      const registered = registrar.register(definition.accelerator, () =>
        onAction(definition.action),
      );
      return { ...definition, registered: registered === true };
    } catch {
      return { ...definition, registered: false };
    }
  });
}
