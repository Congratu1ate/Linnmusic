import { isEditableShortcutTarget } from './keyboard-shortcuts';

export type ShortcutHelpLanguage = 'zh-CN' | 'en-US';
export type ShortcutHelpSectionId = 'playback' | 'media-keys' | 'help';

export interface ShortcutHelpItem {
  readonly id: string;
  readonly keys: string;
  readonly description: string;
}

export interface ShortcutHelpSection {
  readonly id: ShortcutHelpSectionId;
  readonly title: string;
  readonly note: string;
  readonly items: readonly ShortcutHelpItem[];
}

/**
 * Lists only shortcuts implemented in this app:
 * - in-app: Space (play/pause), ArrowLeft/ArrowRight (previous/next),
 *   J/L (seek backward/forward 10 seconds);
 * - global: system media keys (play/pause, previous, next);
 * - help panel: ? (open), Esc (close).
 * There are no other keyboard shortcuts in the app.
 */
export function buildShortcutHelpSections(
  language: ShortcutHelpLanguage = 'zh-CN',
): ShortcutHelpSection[] {
  if (language === 'en-US') {
    return [
      {
        id: 'playback',
        title: 'In-app playback',
        note: 'Ignored while focus is in an input, textarea, select or editable area, or when Ctrl/Alt/Meta/Shift is held.',
        items: [
          { id: 'play-pause', keys: 'Space', description: 'Play / Pause' },
          { id: 'previous', keys: '←', description: 'Previous track' },
          { id: 'next', keys: '→', description: 'Next track' },
          { id: 'seek-backward', keys: 'J', description: 'Rewind 10 seconds' },
          { id: 'seek-forward', keys: 'L', description: 'Forward 10 seconds' },
        ],
      },
      {
        id: 'media-keys',
        title: 'System media keys',
        note: 'Windows uses the system media session (SMTC); other platforms use global shortcuts.',
        items: [
          {
            id: 'media-keys',
            keys: 'Media keys',
            description: 'Play / Pause, previous, next',
          },
        ],
      },
      {
        id: 'help',
        title: 'Help panel',
        note: 'Press ? outside an editable field to open; press Esc to close.',
        items: [
          { id: 'help-open', keys: '?', description: 'Open shortcut help' },
          { id: 'help-close', keys: 'Esc', description: 'Close shortcut help' },
        ],
      },
    ];
  }
  return [
    {
      id: 'playback',
      title: '播放控制（应用内）',
      note: '焦点在输入框、文本域、下拉框或可编辑区域时不触发；带 Ctrl/Alt/Meta/Shift 修饰键时不触发。',
      items: [
        { id: 'play-pause', keys: 'Space', description: '播放 / 暂停' },
        { id: 'previous', keys: '←', description: '上一首' },
        { id: 'next', keys: '→', description: '下一首' },
        { id: 'seek-backward', keys: 'J', description: '快退 10 秒' },
        { id: 'seek-forward', keys: 'L', description: '快进 10 秒' },
      ],
    },
    {
      id: 'media-keys',
      title: '系统媒体键',
      note: 'Windows 经系统媒体会话（SMTC）处理；其他平台使用全局快捷键。',
      items: [{ id: 'media-keys', keys: '媒体键', description: '播放 / 暂停、上一首、下一首' }],
    },
    {
      id: 'help',
      title: '帮助面板',
      note: '在非可编辑区域按 ? 打开；按 Esc 关闭。',
      items: [
        { id: 'help-open', keys: '?', description: '打开快捷键帮助' },
        { id: 'help-close', keys: 'Esc', description: '关闭快捷键帮助' },
      ],
    },
  ];
}

export interface ShortcutHelpKeyEvent {
  readonly key: string;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
  readonly shiftKey?: boolean;
  readonly repeat?: boolean;
  readonly isComposing?: boolean;
  readonly target?: unknown;
}

export type ShortcutHelpKeyAction = 'open' | 'close';

/**
 * Resolves the help-panel hotkeys: '?' opens the panel only outside editable
 * fields (and without Ctrl/Meta/Alt, repeats or IME composition); Esc closes
 * an open panel. Everything else returns null so normal typing/input is untouched.
 */
export function resolveShortcutHelpKey(
  event: ShortcutHelpKeyEvent,
  isOpen: boolean,
): ShortcutHelpKeyAction | null {
  if (event.key === 'Escape') {
    if (!isOpen) return null;
    if (event.isComposing === true) return null;
    return 'close';
  }
  if (event.key !== '?') return null;
  if (isOpen) return null;
  if (event.ctrlKey === true || event.metaKey === true || event.altKey === true) return null;
  if (event.repeat === true || event.isComposing === true) return null;
  if (isEditableShortcutTarget(event.target)) return null;
  return 'open';
}
