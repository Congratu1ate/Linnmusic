import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_APP_SETTINGS } from '@linnmusic/shared';
import { SettingsService } from '../../apps/desktop/src/main/services/settings.service';

describe('SettingsService persistence', () => {
  let dir: string;
  let settingsPath: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'linnmusic-settings-'));
    settingsPath = join(dir, 'linnmusic-settings.json');
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('persists partial updates and restores them with a new service instance', async () => {
    const first = new SettingsService({ filePath: settingsPath });
    expect(await first.load()).toEqual(DEFAULT_APP_SETTINGS);

    const updated = await first.updateSettings({
      theme: 'light',
      locale: 'en-US',
      reducedMotion: true,
      minimizeToTray: true,
      launchAtLogin: true,
      defaultSearchPlatforms: ['spotify', 'kugou'],
    });
    expect(updated).toMatchObject({
      theme: 'light',
      locale: 'en-US',
      reducedMotion: true,
      minimizeToTray: true,
      launchAtLogin: true,
      defaultSearchPlatforms: ['spotify', 'kugou'],
    });

    const stored = JSON.parse(readFileSync(settingsPath, 'utf8')) as Record<string, unknown>;
    expect(stored.theme).toBe('light');
    expect(stored.launchAtLogin).toBe(true);
    expect(stored.defaultSearchPlatforms).toEqual(['spotify', 'kugou']);

    const second = new SettingsService({ filePath: settingsPath });
    expect(await second.load()).toEqual(updated);
  });

  it('falls back to defaults when the settings file is corrupt or invalid', async () => {
    writeFileSync(settingsPath, '{not json', 'utf8');
    expect(await new SettingsService({ filePath: settingsPath }).load()).toEqual(
      DEFAULT_APP_SETTINGS,
    );

    writeFileSync(settingsPath, JSON.stringify({ theme: 'neon' }), 'utf8');
    expect(await new SettingsService({ filePath: settingsPath }).load()).toEqual(
      DEFAULT_APP_SETTINGS,
    );
  });

  it('rejects invalid updates without changing the cached settings', async () => {
    const service = new SettingsService({ filePath: settingsPath });
    await service.load();
    await expect(service.updateSettings({ theme: 'neon' as never })).rejects.toThrow();
    await expect(service.updateSettings({ launchAtLogin: 'yes' as never })).rejects.toThrow();
    expect(await service.load()).toEqual(DEFAULT_APP_SETTINGS);
  });

  it('normalizes missing or invalid launchAtLogin in old or corrupted files to false', async () => {
    const legacy = {
      theme: 'light',
      locale: 'en-US',
      reducedMotion: true,
      minimizeToTray: true,
      defaultSearchPlatforms: ['spotify'],
    };

    writeFileSync(settingsPath, JSON.stringify(legacy), 'utf8');
    expect(await new SettingsService({ filePath: settingsPath }).load()).toEqual({
      ...legacy,
      launchAtLogin: false,
    });

    writeFileSync(settingsPath, JSON.stringify({ ...legacy, launchAtLogin: 'yes' }), 'utf8');
    expect(await new SettingsService({ filePath: settingsPath }).load()).toEqual({
      ...legacy,
      launchAtLogin: false,
    });

    writeFileSync(settingsPath, JSON.stringify({ ...legacy, launchAtLogin: true }), 'utf8');
    expect((await new SettingsService({ filePath: settingsPath }).load()).launchAtLogin).toBe(true);
  });
});
