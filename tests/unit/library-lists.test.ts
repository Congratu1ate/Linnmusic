import { describe, expect, it } from 'vitest';
import type { FavoriteWithPlayback, HistoryWithPlayback, Playlist } from '@linnmusic/shared';
import {
  hasPlaybackUrl,
  sortFavorites,
  sortHistory,
  sortPlaylists,
} from '../../apps/desktop/src/renderer/src/services/library-lists';

function track(id: string, title: string, artists: string[]) {
  return {
    id: `local:${id}`,
    title,
    artists,
    platform: 'local' as const,
    platformTrackId: `/music/${id}.mp3`,
    availability: 'playable' as const,
  };
}

function favorite(
  id: string,
  title: string,
  artists: string[],
  favoritedAt: string,
  playbackUrl?: string,
): FavoriteWithPlayback {
  return {
    track: track(id, title, artists),
    favoritedAt,
    ...(playbackUrl ? { playbackUrl } : {}),
  };
}

function history(
  id: string,
  title: string,
  artists: string[],
  playedAt: string,
): HistoryWithPlayback {
  return { id, track: track(id, title, artists), playedAt };
}

function playlist(id: string, name: string, updatedAt: string, trackCount: number): Playlist {
  return {
    id,
    name,
    trackCount,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt,
  };
}

describe('library list sorting', () => {
  it('sorts favorites by recent, title and artist without mutating input', () => {
    const entries = [
      favorite('1', 'Zebra', ['Beta'], '2026-12-28T00:00:00.000Z'),
      favorite('2', 'Apple', ['Gamma'], '2026-12-29T00:00:00.000Z'),
      favorite('3', 'Mango', ['Alpha'], '2026-12-27T00:00:00.000Z'),
    ];
    expect(sortFavorites(entries).map((entry) => entry.track.id)).toEqual([
      'local:2',
      'local:1',
      'local:3',
    ]);
    expect(sortFavorites(entries, 'title').map((entry) => entry.track.title)).toEqual([
      'Apple',
      'Mango',
      'Zebra',
    ]);
    expect(sortFavorites(entries, 'artist').map((entry) => entry.track.artists[0])).toEqual([
      'Alpha',
      'Beta',
      'Gamma',
    ]);
    expect(entries.map((entry) => entry.track.id)).toEqual(['local:1', 'local:2', 'local:3']);
  });

  it('sorts history by recent, title and artist', () => {
    const entries = [
      history('h1', 'Zebra', ['Beta'], '2026-12-28T00:00:00.000Z'),
      history('h2', 'Apple', ['Gamma'], '2026-12-29T00:00:00.000Z'),
      history('h3', 'Mango', ['Alpha'], '2026-12-27T00:00:00.000Z'),
    ];
    expect(sortHistory(entries).map((entry) => entry.id)).toEqual(['h2', 'h1', 'h3']);
    expect(sortHistory(entries, 'title').map((entry) => entry.track.title)).toEqual([
      'Apple',
      'Mango',
      'Zebra',
    ]);
    expect(sortHistory(entries, 'artist').map((entry) => entry.track.artists[0])).toEqual([
      'Alpha',
      'Beta',
      'Gamma',
    ]);
  });

  it('sorts playlists by recent update, name and track count', () => {
    const playlists = [
      playlist('p1', 'Road Trip', '2026-12-28T00:00:00.000Z', 3),
      playlist('p2', 'Chill', '2026-12-29T00:00:00.000Z', 5),
      playlist('p3', 'Focus', '2026-12-27T00:00:00.000Z', 5),
    ];
    expect(sortPlaylists(playlists).map((item) => item.id)).toEqual(['p2', 'p1', 'p3']);
    expect(sortPlaylists(playlists, 'name').map((item) => item.name)).toEqual([
      'Chill',
      'Focus',
      'Road Trip',
    ]);
    expect(sortPlaylists(playlists, 'tracks').map((item) => item.id)).toEqual(['p2', 'p3', 'p1']);
  });

  it('treats only non-empty playback URLs as playable and handles empty lists', () => {
    expect(hasPlaybackUrl({ playbackUrl: 'file:///C:/music/a.mp3' })).toBe(true);
    expect(hasPlaybackUrl({ playbackUrl: '' })).toBe(false);
    expect(hasPlaybackUrl({})).toBe(false);
    expect(sortFavorites([])).toEqual([]);
    expect(sortHistory([])).toEqual([]);
    expect(sortPlaylists([])).toEqual([]);
  });
});
