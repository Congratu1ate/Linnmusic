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
      defaultVolume: 0.42,
      muted: true,
      repeatMode: 'all',
      shuffle: true,
      playbackRate: 1.25,
      defaultSearchPlatforms: ['spotify', 'kugou'],
    });
    expect(updated).toMatchObject({
      theme: 'light',
      locale: 'en-US',
      reducedMotion: true,
      minimizeToTray: true,
      launchAtLogin: true,
      defaultVolume: 0.42,
      muted: true,
      repeatMode: 'all',
      shuffle: true,
      playbackRate: 1.25,
      defaultSearchPlatforms: ['spotify', 'kugou'],
    });

    const stored = JSON.parse(readFileSync(settingsPath, 'utf8')) as Record<string, unknown>;
    expect(stored.theme).toBe('light');
    expect(stored.launchAtLogin).toBe(true);
    expect(stored.defaultVolume).toBe(0.42);
    expect(stored.muted).toBe(true);
    expect(stored.repeatMode).toBe('all');
    expect(stored.shuffle).toBe(true);
    expect(stored.playbackRate).toBe(1.25);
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
    await expect(service.updateSettings({ defaultVolume: 1.5 as never })).rejects.toThrow();
    await expect(service.updateSettings({ muted: 'yes' as never })).rejects.toThrow();
    await expect(service.updateSettings({ repeatMode: 'loop' as never })).rejects.toThrow();
    await expect(service.updateSettings({ shuffle: 'yes' as never })).rejects.toThrow();
    await expect(service.updateSettings({ playbackRate: 0.4 as never })).rejects.toThrow();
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
      defaultVolume: 0.8,
      muted: false,
      repeatMode: 'off',
      shuffle: false,
      playbackRate: 1,
    });

    writeFileSync(settingsPath, JSON.stringify({ ...legacy, launchAtLogin: 'yes' }), 'utf8');
    expect(await new SettingsService({ filePath: settingsPath }).load()).toEqual({
      ...legacy,
      launchAtLogin: false,
      defaultVolume: 0.8,
      muted: false,
      repeatMode: 'off',
      shuffle: false,
      playbackRate: 1,
    });

    writeFileSync(settingsPath, JSON.stringify({ ...legacy, launchAtLogin: true }), 'utf8');
    expect((await new SettingsService({ filePath: settingsPath }).load()).launchAtLogin).toBe(true);
  });

  it('normalizes missing or invalid defaultVolume in old or corrupted files to 0.8', async () => {
    const legacy = {
      theme: 'light',
      locale: 'en-US',
      reducedMotion: true,
      minimizeToTray: true,
      launchAtLogin: false,
      defaultSearchPlatforms: ['spotify'],
    };

    writeFileSync(settingsPath, JSON.stringify(legacy), 'utf8');
    expect(await new SettingsService({ filePath: settingsPath }).load()).toEqual({
      ...legacy,
      defaultVolume: 0.8,
      muted: false,
      repeatMode: 'off',
      shuffle: false,
      playbackRate: 1,
    });

    for (const invalid of ['loud', 1.5, -0.2, null]) {
      writeFileSync(settingsPath, JSON.stringify({ ...legacy, defaultVolume: invalid }), 'utf8');
      expect((await new SettingsService({ filePath: settingsPath }).load()).defaultVolume).toBe(
        0.8,
      );
    }

    for (const valid of [0, 0.35, 1]) {
      writeFileSync(settingsPath, JSON.stringify({ ...legacy, defaultVolume: valid }), 'utf8');
      expect((await new SettingsService({ filePath: settingsPath }).load()).defaultVolume).toBe(
        valid,
      );
    }
  });

  it('normalizes missing or invalid muted in old or corrupted files to false', async () => {
    const legacy = {
      theme: 'light',
      locale: 'en-US',
      reducedMotion: true,
      minimizeToTray: true,
      launchAtLogin: false,
      defaultVolume: 0.37,
      defaultSearchPlatforms: ['spotify'],
    };

    writeFileSync(settingsPath, JSON.stringify(legacy), 'utf8');
    expect(await new SettingsService({ filePath: settingsPath }).load()).toEqual({
      ...legacy,
      muted: false,
      repeatMode: 'off',
      shuffle: false,
      playbackRate: 1,
    });

    for (const invalid of ['yes', 1, 0, null]) {
      writeFileSync(settingsPath, JSON.stringify({ ...legacy, muted: invalid }), 'utf8');
      expect((await new SettingsService({ filePath: settingsPath }).load()).muted).toBe(false);
    }

    writeFileSync(settingsPath, JSON.stringify({ ...legacy, muted: true }), 'utf8');
    expect((await new SettingsService({ filePath: settingsPath }).load()).muted).toBe(true);
    writeFileSync(settingsPath, JSON.stringify({ ...legacy, muted: false }), 'utf8');
    expect((await new SettingsService({ filePath: settingsPath }).load()).muted).toBe(false);
  });

  it('normalizes missing or invalid repeatMode and shuffle in old or corrupted files', async () => {
    const legacy = {
      theme: 'light',
      locale: 'en-US',
      reducedMotion: true,
      minimizeToTray: true,
      launchAtLogin: false,
      defaultVolume: 0.37,
      muted: true,
      defaultSearchPlatforms: ['spotify'],
    };

    writeFileSync(settingsPath, JSON.stringify(legacy), 'utf8');
    expect(await new SettingsService({ filePath: settingsPath }).load()).toEqual({
      ...legacy,
      repeatMode: 'off',
      shuffle: false,
      playbackRate: 1,
    });

    for (const invalid of ['loop', '', null, 1]) {
      writeFileSync(settingsPath, JSON.stringify({ ...legacy, repeatMode: invalid }), 'utf8');
      expect((await new SettingsService({ filePath: settingsPath }).load()).repeatMode).toBe('off');
    }
    for (const invalid of ['yes', 1, 0, null]) {
      writeFileSync(
        settingsPath,
        JSON.stringify({ ...legacy, repeatMode: 'all', shuffle: invalid }),
        'utf8',
      );
      const loaded = await new SettingsService({ filePath: settingsPath }).load();
      expect(loaded.repeatMode).toBe('all');
      expect(loaded.shuffle).toBe(false);
    }
    for (const valid of ['off', 'all', 'one'] as const) {
      writeFileSync(
        settingsPath,
        JSON.stringify({ ...legacy, repeatMode: valid, shuffle: true }),
        'utf8',
      );
      const loaded = await new SettingsService({ filePath: settingsPath }).load();
      expect(loaded.repeatMode).toBe(valid);
      expect(loaded.shuffle).toBe(true);
    }
  });

  it('normalizes missing or invalid playbackRate in old or corrupted files', async () => {
    const legacy = {
      theme: 'light',
      locale: 'en-US',
      reducedMotion: true,
      minimizeToTray: true,
      launchAtLogin: false,
      defaultVolume: 0.37,
      muted: true,
      repeatMode: 'all',
      shuffle: true,
      defaultSearchPlatforms: ['spotify'],
    };

    writeFileSync(settingsPath, JSON.stringify(legacy), 'utf8');
    expect(await new SettingsService({ filePath: settingsPath }).load()).toEqual({
      ...legacy,
      playbackRate: 1,
    });

    for (const invalid of ['fast', 0.4, 2.01, null, 0]) {
      writeFileSync(settingsPath, JSON.stringify({ ...legacy, playbackRate: invalid }), 'utf8');
      expect((await new SettingsService({ filePath: settingsPath }).load()).playbackRate).toBe(1);
    }
    for (const valid of [0.5, 0.75, 1, 1.25, 1.5, 2]) {
      writeFileSync(settingsPath, JSON.stringify({ ...legacy, playbackRate: valid }), 'utf8');
      expect((await new SettingsService({ filePath: settingsPath }).load()).playbackRate).toBe(
        valid,
      );
    }
    writeFileSync(settingsPath, JSON.stringify({ ...legacy, playbackRate: 1.23 }), 'utf8');
    expect((await new SettingsService({ filePath: settingsPath }).load()).playbackRate).toBe(1.25);
  });
});
