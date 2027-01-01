import { describe, expect, it, vi } from 'vitest';
import {
  GLOBAL_SHORTCUT_DEFINITIONS,
  registerGlobalShortcutSet,
  resolveMediaKeyStrategy,
  type GlobalShortcutRegistrar,
} from '../../apps/desktop/src/main/global-shortcuts';

describe('global shortcut registration', () => {
  it('defines media keys for play/pause, previous and next', () => {
    expect(GLOBAL_SHORTCUT_DEFINITIONS).toEqual([
      { action: 'play-pause', accelerator: 'MediaPlayPause' },
      { action: 'previous', accelerator: 'MediaPreviousTrack' },
      { action: 'next', accelerator: 'MediaNextTrack' },
    ]);
  });

  it('registers all shortcuts and dispatches the matching action', () => {
    const callbacks = new Map<string, () => void>();
    const registrar: GlobalShortcutRegistrar = {
      register: vi.fn((accelerator: string, callback: () => void) => {
        callbacks.set(accelerator, callback);
        return true;
      }),
    };
    const actions: string[] = [];
    const results = registerGlobalShortcutSet(registrar, (action) => actions.push(action));

    expect(results).toEqual(
      GLOBAL_SHORTCUT_DEFINITIONS.map((definition) => ({ ...definition, registered: true })),
    );
    callbacks.get('MediaPlayPause')?.();
    callbacks.get('MediaPreviousTrack')?.();
    callbacks.get('MediaNextTrack')?.();
    expect(actions).toEqual(['play-pause', 'previous', 'next']);
  });

  it('skips a shortcut whose registration is rejected and registers the rest', () => {
    const registered: string[] = [];
    const registrar: GlobalShortcutRegistrar = {
      register: vi.fn((accelerator: string) => {
        if (accelerator === 'MediaPreviousTrack') return false;
        registered.push(accelerator);
        return true;
      }),
    };
    const results = registerGlobalShortcutSet(registrar, () => {});

    expect(results.map((result) => [result.action, result.registered])).toEqual([
      ['play-pause', true],
      ['previous', false],
      ['next', true],
    ]);
    expect(registered).toEqual(['MediaPlayPause', 'MediaNextTrack']);
  });

  it('handles a throwing registration safely without blocking the remaining shortcuts', () => {
    const registered: string[] = [];
    const registrar: GlobalShortcutRegistrar = {
      register: vi.fn((accelerator: string) => {
        if (accelerator === 'MediaPlayPause') throw new Error('registration failed');
        registered.push(accelerator);
        return true;
      }),
    };
    const results = registerGlobalShortcutSet(registrar, () => {});

    expect(results.map((result) => result.registered)).toEqual([false, true, true]);
    expect(registered).toEqual(['MediaPreviousTrack', 'MediaNextTrack']);
  });

  it('uses Chromium Media Session/SMTC for Windows and globalShortcut elsewhere', () => {
    expect(resolveMediaKeyStrategy('win32')).toBe('media-session');
    expect(resolveMediaKeyStrategy('darwin')).toBe('global-shortcut');
    expect(resolveMediaKeyStrategy('linux')).toBe('global-shortcut');
  });
});
