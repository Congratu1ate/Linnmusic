import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  AppSettingsSchema,
  DEFAULT_APP_SETTINGS,
  normalizePersistedSettings,
  type AppSettings,
  type AppSettingsPatch,
} from '@linnmusic/shared';

/**
 * Persists non-sensitive user preferences (theme, locale, layout preferences).
 * Secrets/credentials must never be stored in this file.
 */
export interface SettingsServiceOptions {
  /** Explicit settings file path; defaults to <userData>/linnmusic-settings.json. */
  readonly filePath?: string;
}

export class SettingsService {
  private cached: AppSettings = { ...DEFAULT_APP_SETTINGS };
  private loaded = false;
  private readonly filePathOverride: string | undefined;

  constructor(options: SettingsServiceOptions = {}) {
    this.filePathOverride = options.filePath;
  }

  private async getFilePath(): Promise<string> {
    if (this.filePathOverride) return this.filePathOverride;
    // Imported lazily so unit tests using an explicit filePath never load the
    // Electron runtime (whose binary is downloaded on demand in CI).
    const { app } = await import('electron');
    return join(app.getPath('userData'), 'linnmusic-settings.json');
  }

  async load(): Promise<AppSettings> {
    if (this.loaded) {
      return this.cached;
    }
    try {
      const raw = await readFile(await this.getFilePath(), 'utf8');
      const parsedJson: unknown = JSON.parse(raw);
      const parsed = AppSettingsSchema.safeParse(normalizePersistedSettings(parsedJson));
      this.cached = parsed.success ? parsed.data : { ...DEFAULT_APP_SETTINGS };
    } catch {
      this.cached = { ...DEFAULT_APP_SETTINGS };
    }
    this.loaded = true;
    return this.cached;
  }

  async getSettings(): Promise<AppSettings> {
    return this.load();
  }

  /**
   * Synchronous snapshot of the last loaded/updated settings, for main-process
   * lifecycle decisions (e.g. the window close handler) that cannot await.
   * Returns defaults until load() has run.
   */
  getCurrentSettings(): AppSettings {
    return this.cached;
  }

  async updateSettings(patch: AppSettingsPatch): Promise<AppSettings> {
    const current = await this.load();
    const candidate = AppSettingsSchema.parse({
      ...current,
      ...patch,
    });
    this.cached = candidate;
    const targetPath = await this.getFilePath();
    await mkdir(dirname(targetPath), { recursive: true });
    await writeFile(targetPath, JSON.stringify(candidate, null, 2), 'utf8');
    return candidate;
  }
}

export const settingsService = new SettingsService();
