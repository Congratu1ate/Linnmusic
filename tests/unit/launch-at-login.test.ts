import { describe, expect, it } from 'vitest';
import { normalizeLaunchAtLogin } from '@linnmusic/shared';
import { decideLaunchAtLogin } from '../../apps/desktop/src/main/launch-at-login';

describe('launchAtLogin normalization', () => {
  it('keeps booleans and normalizes missing or invalid values to false', () => {
    expect(normalizeLaunchAtLogin(true)).toBe(true);
    expect(normalizeLaunchAtLogin(false)).toBe(false);
    expect(normalizeLaunchAtLogin(undefined)).toBe(false);
    expect(normalizeLaunchAtLogin(null)).toBe(false);
    expect(normalizeLaunchAtLogin('true')).toBe(false);
    expect(normalizeLaunchAtLogin(1)).toBe(false);
  });
});

describe('launch-at-login application decision', () => {
  it('applies openAtLogin=true when packaged and enabled', () => {
    expect(decideLaunchAtLogin({ isPackaged: true, launchAtLogin: true })).toEqual({
      action: 'apply',
      openAtLogin: true,
    });
  });

  it('applies openAtLogin=false when packaged and disabled', () => {
    expect(decideLaunchAtLogin({ isPackaged: true, launchAtLogin: false })).toEqual({
      action: 'apply',
      openAtLogin: false,
    });
  });

  it('skips changing OS startup items in development mode when enabled', () => {
    expect(decideLaunchAtLogin({ isPackaged: false, launchAtLogin: true })).toEqual({
      action: 'skip',
      reason: 'development',
      openAtLogin: true,
    });
  });

  it('skips changing OS startup items in development mode when disabled', () => {
    expect(decideLaunchAtLogin({ isPackaged: false, launchAtLogin: false })).toEqual({
      action: 'skip',
      reason: 'development',
      openAtLogin: false,
    });
  });
});
