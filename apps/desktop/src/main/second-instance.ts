export interface ExistingWindowState {
  /** Whether a main window reference currently exists. */
  readonly exists: boolean;
  readonly isDestroyed: boolean;
  readonly isMinimized: boolean;
  readonly isVisible: boolean;
}

export type SecondInstanceAction = 'restore' | 'show' | 'focus';

/**
 * Pure plan for Electron's `second-instance` event: bring the existing main
 * window back to the user.
 * - no main window / destroyed window: safe no-op
 * - minimized window: restore, show and focus
 * - hidden window (e.g. hidden to tray): show and focus
 * - already visible window: focus
 */
export function planSecondInstanceActivation(state: ExistingWindowState): SecondInstanceAction[] {
  if (!state.exists || state.isDestroyed) return [];
  const actions: SecondInstanceAction[] = [];
  if (state.isMinimized) actions.push('restore');
  if (state.isMinimized || !state.isVisible) actions.push('show');
  actions.push('focus');
  return actions;
}
