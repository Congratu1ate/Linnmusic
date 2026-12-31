import { z } from 'zod';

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
  defaultSearchPlatforms: [],
};

/** Normalizes a persisted launchAtLogin value; anything but a boolean becomes false. */
export function normalizeLaunchAtLogin(value: unknown): boolean {
  return typeof value === 'boolean' ? value : false;
}

/**
 * Normalizes a raw persisted settings object before strict schema validation:
 * older files may lack launchAtLogin and corrupted files may carry a non-boolean
 * value; both normalize to false while all other fields are validated as before.
 */
export function normalizePersistedSettings(value: unknown): unknown {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
  const record = value as Record<string, unknown>;
  return { ...record, launchAtLogin: normalizeLaunchAtLogin(record.launchAtLogin) };
}
