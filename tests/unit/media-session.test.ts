import { describe, expect, it } from 'vitest';
import {
  MEDIA_SESSION_ACTION_NAMES,
  normalizeMediaMetadata,
  normalizePlaybackState,
} from '../../apps/desktop/src/renderer/src/services/media-session';

describe('media session metadata normalization', () => {
  it('maps title, artists and album from the current track', () => {
    expect(
      normalizeMediaMetadata({
        title: '  Test Song  ',
        artists: ['Artist A', 'Artist B'],
        album: '  Test Album  ',
      }),
    ).toEqual({ title: 'Test Song', artist: 'Artist A, Artist B', album: 'Test Album' });
  });

  it('leaves missing fields empty instead of inventing values', () => {
    expect(normalizeMediaMetadata({ title: 'Test Song' })).toEqual({
      title: 'Test Song',
      artist: '',
      album: '',
    });
    expect(
      normalizeMediaMetadata({ title: 'Test Song', artists: ['', '  ', 5], album: '   ' }),
    ).toEqual({ title: 'Test Song', artist: '', album: '' });
    expect(normalizeMediaMetadata(null)).toEqual({ title: '', artist: '', album: '' });
    expect(normalizeMediaMetadata(undefined)).toEqual({ title: '', artist: '', album: '' });
    expect(normalizeMediaMetadata({})).toEqual({ title: '', artist: '', album: '' });
  });
});

describe('media session playback state normalization', () => {
  it.each([
    ['playing', 'playing'],
    ['paused', 'paused'],
    ['idle', 'none'],
    ['loading', 'none'],
    ['error', 'none'],
  ] as const)('maps engine status %s to %s', (status, expected) => {
    expect(normalizePlaybackState(status)).toBe(expected);
  });

  it('falls back to none for unknown or missing statuses', () => {
    expect(normalizePlaybackState('unexpected')).toBe('none');
    expect(normalizePlaybackState(undefined)).toBe('none');
    expect(normalizePlaybackState(42)).toBe('none');
  });

  it('exposes the four supported media session action names', () => {
    expect([...MEDIA_SESSION_ACTION_NAMES]).toEqual([
      'play',
      'pause',
      'previoustrack',
      'nexttrack',
    ]);
  });
});
