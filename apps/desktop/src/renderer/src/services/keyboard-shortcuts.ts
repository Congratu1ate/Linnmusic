export type PlayerKeyboardAction =
  'toggle-play' | 'previous' | 'next' | 'seek-backward' | 'seek-forward';

export const SEEK_STEP_MS = 10_000;

export interface KeyboardShortcutContext {
  readonly hasTrack?: boolean;
  readonly durationMs?: number;
}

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
 * Clamps a relative seek target to [0, duration]. Invalid/unknown duration
 * collapses to 0 so a seek shortcut can never move past an unknown track end.
 */
export function clampSeekPosition(positionMs: number, deltaMs: number, durationMs: number): number {
  const duration = Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 0;
  const position = Number.isFinite(positionMs) ? positionMs : 0;
  const delta = Number.isFinite(deltaMs) ? deltaMs : 0;
  return Math.min(duration, Math.max(0, Math.round(position + delta)));
}

/**
 * Maps a keydown snapshot to a player transport action or null when the event
 * is not a shortcut / must be ignored (so normal typing and scrolling stay intact).
 * J/L seek shortcuts require a current track with a known positive duration.
 */
export function resolveKeyboardShortcut(
  event: KeyboardShortcutEventLike,
  context: KeyboardShortcutContext = {},
): PlayerKeyboardAction | null {
  if (shouldIgnoreKeyboardShortcut(event)) return null;
  if (event.key === ' ' || event.key === 'Spacebar') return 'toggle-play';
  if (event.key === 'ArrowLeft') return 'previous';
  if (event.key === 'ArrowRight') return 'next';
  const key = event.key.toLowerCase();
  if (key === 'j' || key === 'l') {
    if (context.hasTrack !== true) return null;
    if (
      typeof context.durationMs !== 'number' ||
      !Number.isFinite(context.durationMs) ||
      context.durationMs <= 0
    ) {
      return null;
    }
    return key === 'j' ? 'seek-backward' : 'seek-forward';
  }
  return null;
}
