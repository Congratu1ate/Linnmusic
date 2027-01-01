import { normalizeMuted } from '@linnmusic/shared';

export interface MuteSetter {
  setMuted(muted: boolean): void;
}

export interface MutedSettingSource {
  readonly muted?: unknown;
}

/**
 * Restores the persisted muted flag onto the player during startup.
 * Missing or invalid settings fall back to the existing default (false).
 */
export function restorePlayerMuted(
  settings: MutedSettingSource | null | undefined,
  target: MuteSetter,
): boolean {
  const muted = normalizeMuted(settings?.muted);
  target.setMuted(muted);
  return muted;
}

export const MUTE_SAVE_DEBOUNCE_MS = 300;

export interface MuteDebounceScheduler {
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(handle: unknown): void;
}

const defaultScheduler: MuteDebounceScheduler = {
  setTimeout: (callback, delayMs) => setTimeout(callback, delayMs),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface DebouncedMutedSaver {
  /** Records a mute change; only the latest value is saved after the quiet period. */
  queue(muted: unknown): void;
  /** Saves a pending value immediately (cancels the timer). */
  flush(): void;
  /** Drops any pending value without saving. */
  cancel(): void;
}

/**
 * Debounces persistence of mute toggles so rapid toggling does not write the
 * settings file on every click. Values are normalized before saving; invalid
 * inputs fall back to the default muted=false.
 */
export function createDebouncedMutedSaver(
  save: (muted: boolean) => void,
  options: {
    readonly debounceMs?: number;
    readonly scheduler?: MuteDebounceScheduler;
  } = {},
): DebouncedMutedSaver {
  const debounceMs = options.debounceMs ?? MUTE_SAVE_DEBOUNCE_MS;
  const scheduler = options.scheduler ?? defaultScheduler;
  let timer: unknown;
  let pending: boolean | null = null;
  let lastSaved: boolean | null = null;

  const flush = (): void => {
    if (timer !== undefined) {
      scheduler.clearTimeout(timer);
      timer = undefined;
    }
    if (pending === null) return;
    const value = pending;
    pending = null;
    if (value === lastSaved) return;
    lastSaved = value;
    save(value);
  };

  return {
    queue(muted) {
      const normalized = normalizeMuted(muted);
      if (pending === null && normalized === lastSaved) return;
      pending = normalized;
      if (timer !== undefined) scheduler.clearTimeout(timer);
      timer = scheduler.setTimeout(() => {
        timer = undefined;
        flush();
      }, debounceMs);
    },
    flush,
    cancel() {
      if (timer !== undefined) {
        scheduler.clearTimeout(timer);
        timer = undefined;
      }
      pending = null;
    },
  };
}
