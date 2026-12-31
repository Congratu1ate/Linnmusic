import { describe, expect, it } from 'vitest';
import { resolveLyricsPlaceholder } from '../../apps/desktop/src/renderer/src/services/lyrics-placeholder';

describe('lyrics placeholder states and copy', () => {
  it('reports no track playing when there is no current track', () => {
    expect(resolveLyricsPlaceholder(null)).toEqual({
      state: 'no-track',
      title: '歌词',
      message: '暂无播放中的曲目，歌词不可用。',
    });
    expect(resolveLyricsPlaceholder(undefined, 'en-US')).toEqual({
      state: 'no-track',
      title: 'Lyrics',
      message: 'No track is playing; lyrics are unavailable.',
    });
  });

  it('reports local tracks as having no lyrics source', () => {
    expect(resolveLyricsPlaceholder({ platform: 'local' })).toEqual({
      state: 'local-unavailable',
      title: '歌词',
      message: '本地曲目暂无歌词来源，歌词不可用。',
    });
    expect(resolveLyricsPlaceholder({ platform: 'local' }, 'en-US')).toEqual({
      state: 'local-unavailable',
      title: 'Lyrics',
      message: 'No lyrics source is available for this local track.',
    });
  });

  it('reports external platforms as not connected yet', () => {
    expect(resolveLyricsPlaceholder({ platform: 'spotify' })).toEqual({
      state: 'external-unavailable',
      title: '歌词',
      message: '外部平台歌词暂未接通。',
    });
    expect(resolveLyricsPlaceholder({ platform: 'netease' }, 'en-US')).toEqual({
      state: 'external-unavailable',
      title: 'Lyrics',
      message: 'Lyrics are not connected for external platforms yet.',
    });
    expect(resolveLyricsPlaceholder({ platform: 'kugou' }).state).toBe('external-unavailable');
    expect(resolveLyricsPlaceholder({ platform: undefined }).state).toBe('external-unavailable');
  });
});
