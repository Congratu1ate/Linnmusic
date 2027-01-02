import { normalizePlaybackRate } from '@linnmusic/shared';

export interface PlaybackRateSetter {
  setPlaybackRate(playbackRate: number): void;
}

export interface PlaybackRateSettingSource {
  readonly playbackRate?: unknown;
}

/**
 * Restores the persisted playback rate onto the player during startup.
 * Missing or invalid settings fall back to the default rate (1).
 */
export function restorePlaybackRate(
  settings: PlaybackRateSettingSource | null | undefined,
  target: PlaybackRateSetter,
): number {
  const playbackRate = normalizePlaybackRate(settings?.playbackRate);
  target.setPlaybackRate(playbackRate);
  return playbackRate;
}

export const PLAYBACK_RATE_SAVE_DEBOUNCE_MS = 300;

export interface PlaybackRateScheduler {
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(handle: unknown): void;
}

const defaultScheduler: PlaybackRateScheduler = {
  setTimeout: (callback, delayMs) => setTimeout(callback, delayMs),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface DebouncedPlaybackRateSaver {
  /** Records a rate change; only the latest value is saved after the quiet period. */
  queue(playbackRate: unknown): void;
  /** Saves a pending value immediately (cancels the timer). */
  flush(): void;
  /** Drops any pending value without saving. */
  cancel(): void;
}

/**
 * Debounces persistence of playback-speed changes. Values are normalized
 * before saving; rapid preset cycling saves only the final normalized rate.
 */
export function createDebouncedPlaybackRateSaver(
  save: (playbackRate: number) => void,
  options: {
    readonly debounceMs?: number;
    readonly scheduler?: PlaybackRateScheduler;
  } = {},
): DebouncedPlaybackRateSaver {
  const debounceMs = options.debounceMs ?? PLAYBACK_RATE_SAVE_DEBOUNCE_MS;
  const scheduler = options.scheduler ?? defaultScheduler;
  let timer: unknown;
  let pending: number | null = null;
  let lastSaved: number | null = null;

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
    queue(playbackRate) {
      const normalized = normalizePlaybackRate(playbackRate);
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
