import { z } from 'zod';
import {
  DEFAULT_PLAYER_VOLUME,
  DEFAULT_PLAYBACK_RATE,
  PlaybackRateSchema,
  RepeatModeSchema,
  normalizePlaybackRate,
  type RepeatMode,
} from './player';

export const ThemeModeSchema = z.enum(['dark', 'light']);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export const LocaleSchema = z.enum(['zh-CN', 'en-US']);
export type Locale = z.infer<typeof LocaleSchema>;

export const AppSettingsSchema = z.object({
  theme: ThemeModeSchema,
  locale: LocaleSchema,
  reducedMotion: z.boolean(),
  minimizeToTray: z.boolean(),
  launchAtLogin: z.boolean(),
  defaultVolume: z.number().min(0).max(1),
  muted: z.boolean(),
  repeatMode: RepeatModeSchema,
  shuffle: z.boolean(),
  playbackRate: PlaybackRateSchema,
  defaultSearchPlatforms: z.array(z.string().min(1)),
});

export type AppSettings = z.infer<typeof AppSettingsSchema>;

export const AppSettingsPatchSchema = AppSettingsSchema.partial();
export type AppSettingsPatch = z.infer<typeof AppSettingsPatchSchema>;

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'dark',
  locale: 'zh-CN',
  reducedMotion: false,
  minimizeToTray: false,
  launchAtLogin: false,
  defaultVolume: DEFAULT_PLAYER_VOLUME,
  muted: false,
  repeatMode: 'off',
  shuffle: false,
  playbackRate: DEFAULT_PLAYBACK_RATE,
  defaultSearchPlatforms: [],
};

/** Normalizes a persisted launchAtLogin value; anything but a boolean becomes false. */
export function normalizeLaunchAtLogin(value: unknown): boolean {
  return typeof value === 'boolean' ? value : false;
}

/**
 * Normalizes a persisted defaultVolume: finite numbers already in [0, 1] are
 * kept; missing, non-numeric, non-finite or out-of-range values fall back to
 * the existing player default (0.8) rather than inventing a new volume.
 */
export function normalizeDefaultVolume(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_PLAYER_VOLUME;
  if (value < 0 || value > 1) return DEFAULT_PLAYER_VOLUME;
  return value;
}

/** Normalizes a persisted muted value; only boolean true mutes, missing/invalid -> false. */
export function normalizeMuted(value: unknown): boolean {
  return value === true;
}

/** Normalizes a persisted repeat mode; anything outside off/all/one becomes off. */
export function normalizeRepeatMode(value: unknown): RepeatMode {
  return value === 'all' || value === 'one' || value === 'off' ? value : 'off';
}

/** Normalizes a persisted shuffle flag; only boolean true enables shuffle. */
export function normalizeShuffle(value: unknown): boolean {
  return value === true;
}

/**
 * Normalizes a raw persisted settings object before strict schema validation:
 * older files may lack launchAtLogin and corrupted files may carry a non-boolean
 * value; older files may also lack defaultVolume. All other fields are still
 * validated strictly as before.
 */
export function normalizePersistedSettings(value: unknown): unknown {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
  const record = value as Record<string, unknown>;
  return {
    ...record,
    launchAtLogin: normalizeLaunchAtLogin(record.launchAtLogin),
    defaultVolume: normalizeDefaultVolume(record.defaultVolume),
    muted: normalizeMuted(record.muted),
    repeatMode: normalizeRepeatMode(record.repeatMode),
    shuffle: normalizeShuffle(record.shuffle),
    playbackRate: normalizePlaybackRate(record.playbackRate),
  };
}
