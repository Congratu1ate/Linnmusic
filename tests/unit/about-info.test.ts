import { describe, expect, it } from 'vitest';
import {
  formatAboutVersionRows,
  normalizeAboutInfo,
  normalizeVersion,
} from '../../apps/desktop/src/renderer/src/services/about-info';

const systemInfo = {
  appName: 'Linnmusic',
  appVersion: '0.1.0',
  electronVersion: '45.8.2',
  chromeVersion: '146.0.0.0',
  nodeVersion: '24.24.0',
};

describe('about version normalization', () => {
  it('trims version strings and treats blanks or unknown placeholders as unavailable', () => {
    expect(normalizeVersion(' 0.1.0 ')).toBe('0.1.0');
    expect(normalizeVersion('45.8.2')).toBe('45.8.2');
    expect(normalizeVersion('')).toBeNull();
    expect(normalizeVersion('   ')).toBeNull();
    expect(normalizeVersion('unknown')).toBeNull();
    expect(normalizeVersion('UNKNOWN')).toBeNull();
    expect(normalizeVersion(undefined)).toBeNull();
    expect(normalizeVersion(null)).toBeNull();
    expect(normalizeVersion(42)).toBeNull();
  });

  it('normalizes system info and returns null for missing or non-object payloads', () => {
    expect(normalizeAboutInfo(systemInfo)).toEqual(systemInfo);
    expect(normalizeAboutInfo(null)).toBeNull();
    expect(normalizeAboutInfo(undefined)).toBeNull();
    expect(normalizeAboutInfo('not-an-object')).toBeNull();
  });

  it('normalizes invalid fields individually without inventing values', () => {
    expect(
      normalizeAboutInfo({
        appName: '   ',
        appVersion: '0.1.0',
        electronVersion: 'unknown',
        chromeVersion: 123,
        nodeVersion: '',
      }),
    ).toEqual({
      appName: null,
      appVersion: '0.1.0',
      electronVersion: null,
      chromeVersion: null,
      nodeVersion: null,
    });
  });
});

describe('about version formatting', () => {
  it('formats localized rows from real version values', () => {
    expect(formatAboutVersionRows(systemInfo, 'zh-CN')).toEqual([
      { id: 'app', label: '应用版本', value: '0.1.0' },
      { id: 'electron', label: 'Electron', value: '45.8.2' },
      { id: 'chrome', label: 'Chrome', value: '146.0.0.0' },
      { id: 'node', label: 'Node', value: '24.24.0' },
    ]);
    expect(formatAboutVersionRows(systemInfo, 'en-US')).toEqual([
      { id: 'app', label: 'App Version', value: '0.1.0' },
      { id: 'electron', label: 'Electron', value: '45.8.2' },
      { id: 'chrome', label: 'Chrome', value: '146.0.0.0' },
      { id: 'node', label: 'Node', value: '24.24.0' },
    ]);
  });

  it('shows unavailable instead of inventing versions when info is missing', () => {
    expect(formatAboutVersionRows(null, 'zh-CN')).toEqual([
      { id: 'app', label: '应用版本', value: '不可用' },
      { id: 'electron', label: 'Electron', value: '不可用' },
      { id: 'chrome', label: 'Chrome', value: '不可用' },
      { id: 'node', label: 'Node', value: '不可用' },
    ]);
    expect(formatAboutVersionRows(null, 'en-US')).toEqual([
      { id: 'app', label: 'App Version', value: 'Unavailable' },
      { id: 'electron', label: 'Electron', value: 'Unavailable' },
      { id: 'chrome', label: 'Chrome', value: 'Unavailable' },
      { id: 'node', label: 'Node', value: 'Unavailable' },
    ]);
    expect(
      formatAboutVersionRows({ ...systemInfo, electronVersion: 'unknown' }, 'zh-CN')[1],
    ).toEqual({ id: 'electron', label: 'Electron', value: '不可用' });
  });
});
