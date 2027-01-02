import { describe, expect, it } from 'vitest';
import {
  clampSeekPosition,
  hasShortcutModifier,
  isEditableShortcutTarget,
  resolveKeyboardShortcut,
  shouldIgnoreKeyboardShortcut,
} from '../../apps/desktop/src/renderer/src/services/keyboard-shortcuts';

describe('in-app keyboard shortcut resolution', () => {
  it('maps Space, ArrowLeft and ArrowRight when focus is not editable', () => {
    expect(resolveKeyboardShortcut({ key: ' ' })).toBe('toggle-play');
    expect(resolveKeyboardShortcut({ key: 'Spacebar' })).toBe('toggle-play');
    expect(resolveKeyboardShortcut({ key: 'ArrowLeft' })).toBe('previous');
    expect(resolveKeyboardShortcut({ key: 'ArrowRight' })).toBe('next');
    expect(resolveKeyboardShortcut({ key: 'Enter' })).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'a' })).toBeNull();
  });

  it('maps J/L to 10-second seek actions only with a track and known duration', () => {
    const context = { hasTrack: true, durationMs: 60_000 };
    expect(resolveKeyboardShortcut({ key: 'j' }, context)).toBe('seek-backward');
    expect(resolveKeyboardShortcut({ key: 'l' }, context)).toBe('seek-forward');
    expect(resolveKeyboardShortcut({ key: 'J' }, context)).toBe('seek-backward');
    expect(resolveKeyboardShortcut({ key: 'L' }, context)).toBe('seek-forward');
    expect(resolveKeyboardShortcut({ key: 'j' })).toBeNull();
    expect(
      resolveKeyboardShortcut({ key: 'l' }, { hasTrack: false, durationMs: 60_000 }),
    ).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'j' }, { hasTrack: true, durationMs: 0 })).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'l' }, { hasTrack: true, durationMs: -1 })).toBeNull();
    expect(
      resolveKeyboardShortcut(
        { key: 'j', target: { tagName: 'INPUT' } },
        { hasTrack: true, durationMs: 60_000 },
      ),
    ).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'l', ctrlKey: true }, context)).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'J', shiftKey: true }, context)).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'j', repeat: true }, context)).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'j', isComposing: true }, context)).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'k' }, context)).toBeNull();
  });

  it('clamps relative seek targets to 0..duration', () => {
    expect(clampSeekPosition(30_000, -10_000, 60_000)).toBe(20_000);
    expect(clampSeekPosition(5_000, -10_000, 60_000)).toBe(0);
    expect(clampSeekPosition(55_000, 10_000, 60_000)).toBe(60_000);
    expect(clampSeekPosition(0, -10_000, 60_000)).toBe(0);
    expect(clampSeekPosition(30_000, 10_000, 0)).toBe(0);
    expect(clampSeekPosition(Number.NaN, 10_000, 60_000)).toBe(10_000);
    expect(clampSeekPosition(30_000, 10_000, Number.NaN)).toBe(0);
    expect(clampSeekPosition(30_000, 10_000, -100)).toBe(0);
  });

  it('ignores any modifier key', () => {
    expect(hasShortcutModifier({ key: ' ', ctrlKey: true })).toBe(true);
    expect(resolveKeyboardShortcut({ key: ' ', ctrlKey: true })).toBeNull();
    expect(resolveKeyboardShortcut({ key: ' ', metaKey: true })).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'ArrowLeft', altKey: true })).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'ArrowRight', shiftKey: true })).toBeNull();
  });

  it('ignores editable targets (input, textarea, select, contentEditable)', () => {
    const editableTargets = [
      { tagName: 'INPUT' },
      { tagName: 'input' },
      { tagName: 'TEXTAREA' },
      { tagName: 'SELECT' },
      { isContentEditable: true },
    ];
    for (const target of editableTargets) {
      expect(isEditableShortcutTarget(target)).toBe(true);
      expect(resolveKeyboardShortcut({ key: ' ', target })).toBeNull();
      expect(resolveKeyboardShortcut({ key: 'ArrowLeft', target })).toBeNull();
      expect(resolveKeyboardShortcut({ key: 'ArrowRight', target })).toBeNull();
    }
    expect(isEditableShortcutTarget({ tagName: 'BUTTON' })).toBe(false);
    expect(resolveKeyboardShortcut({ key: ' ', target: { tagName: 'BUTTON' } })).toBe(
      'toggle-play',
    );
  });

  it('ignores repeated keydown events and IME composition', () => {
    expect(shouldIgnoreKeyboardShortcut({ key: ' ', repeat: true })).toBe(true);
    expect(resolveKeyboardShortcut({ key: ' ', repeat: true })).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'ArrowRight', isComposing: true })).toBeNull();
  });

  it('handles missing or malformed targets safely', () => {
    expect(isEditableShortcutTarget(undefined)).toBe(false);
    expect(isEditableShortcutTarget(null)).toBe(false);
    expect(resolveKeyboardShortcut({ key: ' ', target: null })).toBe('toggle-play');
    expect(resolveKeyboardShortcut({ key: 'ArrowLeft', target: 'not-an-element' })).toBe(
      'previous',
    );
  });
});
