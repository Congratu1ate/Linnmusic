import { normalizeDefaultVolume } from '@linnmusic/shared';

export interface VolumeSetter {
  setVolume(volume: number): void;
}

export interface VolumeSettingSource {
  readonly defaultVolume?: unknown;
}

/**
 * Restores the persisted defaultVolume onto the player during startup.
 * Missing or invalid settings fall back to the existing default (0.8).
 */
export function restorePlayerVolume(
  settings: VolumeSettingSource | null | undefined,
  target: VolumeSetter,
): number {
  const volume = normalizeDefaultVolume(settings?.defaultVolume);
  target.setVolume(volume);
  return volume;
}

export const VOLUME_SAVE_DEBOUNCE_MS = 300;

export interface VolumeDebounceScheduler {
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(handle: unknown): void;
}

const defaultScheduler: VolumeDebounceScheduler = {
  setTimeout: (callback, delayMs) => setTimeout(callback, delayMs),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface DebouncedVolumeSaver {
  /** Records a volume change; only the latest value is saved after the quiet period. */
  queue(volume: number): void;
  /** Saves a pending value immediately (cancels the timer). */
  flush(): void;
  /** Drops any pending value without saving. */
  cancel(): void;
}

/**
 * Debounces persistence of volume changes so dragging the slider does not
 * write the settings file for every input event (pixel). Values are normalized
 * before saving; invalid inputs fall back to the existing default volume.
 */
export function createDebouncedVolumeSaver(
  save: (volume: number) => void,
  options: {
    readonly debounceMs?: number;
    readonly scheduler?: VolumeDebounceScheduler;
  } = {},
): DebouncedVolumeSaver {
  const debounceMs = options.debounceMs ?? VOLUME_SAVE_DEBOUNCE_MS;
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
    queue(volume) {
      const normalized = normalizeDefaultVolume(volume);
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
