import { normalizeRepeatMode, normalizeShuffle, type RepeatMode } from '@linnmusic/shared';

export interface PlaybackModeSettingSource {
  readonly repeatMode?: unknown;
  readonly shuffle?: unknown;
}

export interface PlaybackModeTarget {
  setRepeatMode(mode: RepeatMode): void;
  setShuffle(shuffle: boolean): void;
}

export interface NormalizedPlaybackMode {
  readonly repeatMode: RepeatMode;
  readonly shuffle: boolean;
}

/**
 * Restores the persisted repeat/shuffle mode onto the player during startup.
 * Missing or invalid settings fall back to the player defaults (off/false).
 */
export function restorePlaybackMode(
  settings: PlaybackModeSettingSource | null | undefined,
  target: PlaybackModeTarget,
): NormalizedPlaybackMode {
  const repeatMode = normalizeRepeatMode(settings?.repeatMode);
  const shuffle = normalizeShuffle(settings?.shuffle);
  target.setRepeatMode(repeatMode);
  target.setShuffle(shuffle);
  return { repeatMode, shuffle };
}

export const PLAYBACK_MODE_SAVE_DEBOUNCE_MS = 300;

export interface PlaybackModeScheduler {
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(handle: unknown): void;
}

const defaultScheduler: PlaybackModeScheduler = {
  setTimeout: (callback, delayMs) => setTimeout(callback, delayMs),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface PlaybackModePatch {
  readonly repeatMode?: RepeatMode;
  readonly shuffle?: boolean;
}

export interface DebouncedPlaybackModeSaver {
  /** Records repeat/shuffle changes; latest values are saved after the quiet period. */
  queue(patch: { readonly repeatMode?: unknown; readonly shuffle?: unknown }): void;
  /** Saves pending values immediately (cancels the timer). */
  flush(): void;
  /** Drops any pending values without saving. */
  cancel(): void;
}

/**
 * Debounces persistence of repeat/shuffle changes. Rapid toggles are merged
 * into one patch and only the latest value per field is saved after 300ms.
 * Values are normalized before saving; invalid inputs fall back to defaults.
 */
export function createDebouncedPlaybackModeSaver(
  save: (patch: PlaybackModePatch) => void,
  options: {
    readonly debounceMs?: number;
    readonly scheduler?: PlaybackModeScheduler;
  } = {},
): DebouncedPlaybackModeSaver {
  const debounceMs = options.debounceMs ?? PLAYBACK_MODE_SAVE_DEBOUNCE_MS;
  const scheduler = options.scheduler ?? defaultScheduler;
  let timer: unknown;
  let pendingRepeat: RepeatMode | undefined;
  let pendingShuffle: boolean | undefined;
  let lastSavedRepeat: RepeatMode | undefined;
  let lastSavedShuffle: boolean | undefined;

  const flush = (): void => {
    if (timer !== undefined) {
      scheduler.clearTimeout(timer);
      timer = undefined;
    }
    const patch: { repeatMode?: RepeatMode; shuffle?: boolean } = {};
    if (pendingRepeat !== undefined && pendingRepeat !== lastSavedRepeat) {
      patch.repeatMode = pendingRepeat;
    }
    if (pendingShuffle !== undefined && pendingShuffle !== lastSavedShuffle) {
      patch.shuffle = pendingShuffle;
    }
    pendingRepeat = undefined;
    pendingShuffle = undefined;
    if (patch.repeatMode === undefined && patch.shuffle === undefined) return;
    if (patch.repeatMode !== undefined) lastSavedRepeat = patch.repeatMode;
    if (patch.shuffle !== undefined) lastSavedShuffle = patch.shuffle;
    save(patch);
  };

  return {
    queue(input) {
      let changed = false;
      if (input.repeatMode !== undefined) {
        const mode = normalizeRepeatMode(input.repeatMode);
        if (pendingRepeat !== mode) {
          pendingRepeat = mode;
          changed = true;
        }
      }
      if (input.shuffle !== undefined) {
        const shuffle = normalizeShuffle(input.shuffle);
        if (pendingShuffle !== shuffle) {
          pendingShuffle = shuffle;
          changed = true;
        }
      }
      if (!changed) return;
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
      pendingRepeat = undefined;
      pendingShuffle = undefined;
    },
  };
}
