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
  defaultSearchPlatforms: [],
};
