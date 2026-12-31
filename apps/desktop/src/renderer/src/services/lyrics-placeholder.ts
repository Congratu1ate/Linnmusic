export type LyricsLanguage = 'zh-CN' | 'en-US';

export type LyricsPlaceholderState = 'no-track' | 'local-unavailable' | 'external-unavailable';

export interface LyricsPlaceholderView {
  readonly state: LyricsPlaceholderState;
  readonly title: string;
  readonly message: string;
}

export interface LyricsTrackLike {
  readonly platform?: unknown;
}

const TITLES: Record<LyricsLanguage, string> = {
  'zh-CN': '歌词',
  'en-US': 'Lyrics',
};

const MESSAGES: Record<LyricsLanguage, Record<LyricsPlaceholderState, string>> = {
  'zh-CN': {
    'no-track': '暂无播放中的曲目，歌词不可用。',
    'local-unavailable': '本地曲目暂无歌词来源，歌词不可用。',
    'external-unavailable': '外部平台歌词暂未接通。',
  },
  'en-US': {
    'no-track': 'No track is playing; lyrics are unavailable.',
    'local-unavailable': 'No lyrics source is available for this local track.',
    'external-unavailable': 'Lyrics are not connected for external platforms yet.',
  },
};

/**
 * Resolves the honest unavailable state for the lyrics area. There is no lyric
 * source in this milestone, so the helper only produces unavailable copy — it
 * never fabricates lyric lines or calls any lyrics provider.
 */
export function resolveLyricsPlaceholder(
  track: LyricsTrackLike | null | undefined,
  language: LyricsLanguage = 'zh-CN',
): LyricsPlaceholderView {
  const state: LyricsPlaceholderState = !track
    ? 'no-track'
    : track.platform === 'local'
      ? 'local-unavailable'
      : 'external-unavailable';
  return { state, title: TITLES[language], message: MESSAGES[language][state] };
}
