import { describe, expect, it } from 'vitest';
import {
  buildShortcutHelpSections,
  resolveShortcutHelpKey,
} from '../../apps/desktop/src/renderer/src/services/shortcut-help';

describe('shortcut help content', () => {
  it('lists only implemented shortcuts in Chinese', () => {
    const sections = buildShortcutHelpSections('zh-CN');
    expect(sections.map((section) => section.id)).toEqual(['playback', 'media-keys', 'help']);
    expect(sections[0]?.items).toEqual([
      { id: 'play-pause', keys: 'Space', description: '播放 / 暂停' },
      { id: 'previous', keys: '←', description: '上一首' },
      { id: 'next', keys: '→', description: '下一首' },
      { id: 'seek-backward', keys: 'J', description: '快退 10 秒' },
      { id: 'seek-forward', keys: 'L', description: '快进 10 秒' },
    ]);
    expect(sections[1]?.items).toEqual([
      { id: 'media-keys', keys: '媒体键', description: '播放 / 暂停、上一首、下一首' },
    ]);
    expect(sections[2]?.items).toEqual([
      { id: 'help-open', keys: '?', description: '打开快捷键帮助' },
      { id: 'help-close', keys: 'Esc', description: '关闭快捷键帮助' },
    ]);
    expect(sections.flatMap((section) => section.items.map((item) => item.keys))).toEqual([
      'Space',
      '←',
      '→',
      'J',
      'L',
      '媒体键',
      '?',
      'Esc',
    ]);
    expect(sections.every((section) => section.note.length > 0)).toBe(true);
  });

  it('provides English labels for the same real shortcuts', () => {
    const sections = buildShortcutHelpSections('en-US');
    expect(sections.map((section) => section.id)).toEqual(['playback', 'media-keys', 'help']);
    expect(sections[0]?.items.map((item) => item.keys)).toEqual(['Space', '←', '→', 'J', 'L']);
    expect(sections[1]?.items[0]).toEqual({
      id: 'media-keys',
      keys: 'Media keys',
      description: 'Play / Pause, previous, next',
    });
    expect(sections[2]?.items.map((item) => item.keys)).toEqual(['?', 'Esc']);
  });
});

describe('shortcut help key resolution', () => {
  it('opens on ? when closed and closes on Escape when open', () => {
    expect(resolveShortcutHelpKey({ key: '?', shiftKey: true }, false)).toBe('open');
    expect(resolveShortcutHelpKey({ key: '?' }, false)).toBe('open');
    expect(resolveShortcutHelpKey({ key: '?', shiftKey: true }, true)).toBeNull();
    expect(resolveShortcutHelpKey({ key: 'Escape' }, true)).toBe('close');
    expect(resolveShortcutHelpKey({ key: 'Escape' }, false)).toBeNull();
  });

  it('ignores ? in editable targets, with ctrl/meta/alt modifiers, repeats, or IME composition', () => {
    for (const target of [
      { tagName: 'INPUT' },
      { tagName: 'TEXTAREA' },
      { tagName: 'SELECT' },
      { isContentEditable: true },
    ]) {
      expect(resolveShortcutHelpKey({ key: '?', target }, false)).toBeNull();
    }
    expect(resolveShortcutHelpKey({ key: '?', ctrlKey: true }, false)).toBeNull();
    expect(resolveShortcutHelpKey({ key: '?', metaKey: true }, false)).toBeNull();
    expect(resolveShortcutHelpKey({ key: '?', altKey: true }, false)).toBeNull();
    expect(resolveShortcutHelpKey({ key: '?', repeat: true }, false)).toBeNull();
    expect(resolveShortcutHelpKey({ key: '?', isComposing: true }, false)).toBeNull();
    expect(resolveShortcutHelpKey({ key: 'Space' }, false)).toBeNull();
  });
});
