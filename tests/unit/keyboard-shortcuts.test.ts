import { describe, expect, it } from 'vitest';
import {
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
