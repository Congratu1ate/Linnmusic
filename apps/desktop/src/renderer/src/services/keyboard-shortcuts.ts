export type PlayerKeyboardAction = 'toggle-play' | 'previous' | 'next';

export interface KeyboardShortcutEventLike {
  readonly key: string;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
  readonly shiftKey?: boolean;
  readonly repeat?: boolean;
  readonly isComposing?: boolean;
  readonly target?: unknown;
}

interface TargetLike {
  readonly tagName?: unknown;
  readonly isContentEditable?: unknown;
}

const EDITABLE_TAG_NAMES = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/** Whether keyboard focus is inside a control that must keep receiving its normal keys. */
export function isEditableShortcutTarget(target: unknown): boolean {
  if (!target || typeof target !== 'object') return false;
  const candidate = target as TargetLike;
  if (candidate.isContentEditable === true) return true;
  return (
    typeof candidate.tagName === 'string' && EDITABLE_TAG_NAMES.has(candidate.tagName.toUpperCase())
  );
}

/** Any modifier key disables the single-key transport shortcuts. */
export function hasShortcutModifier(event: KeyboardShortcutEventLike): boolean {
  return (
    event.ctrlKey === true ||
    event.metaKey === true ||
    event.altKey === true ||
    event.shiftKey === true
  );
}

export function shouldIgnoreKeyboardShortcut(event: KeyboardShortcutEventLike): boolean {
  return (
    hasShortcutModifier(event) ||
    isEditableShortcutTarget(event.target) ||
    event.repeat === true ||
    event.isComposing === true
  );
}

/**
 * Maps a keydown snapshot to a player transport action or null when the event
 * is not a shortcut / must be ignored (so normal typing and scrolling stay intact).
 */
export function resolveKeyboardShortcut(
  event: KeyboardShortcutEventLike,
): PlayerKeyboardAction | null {
  if (shouldIgnoreKeyboardShortcut(event)) return null;
  if (event.key === ' ' || event.key === 'Spacebar') return 'toggle-play';
  if (event.key === 'ArrowLeft') return 'previous';
  if (event.key === 'ArrowRight') return 'next';
  return null;
}
