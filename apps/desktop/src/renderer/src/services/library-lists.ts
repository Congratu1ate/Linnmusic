import type { FavoriteWithPlayback, HistoryWithPlayback, Playlist } from '@linnmusic/shared';

export type FavoriteSortMode = 'recent' | 'title' | 'artist';
export type HistorySortMode = 'recent' | 'title' | 'artist';
export type PlaylistSortMode = 'recent' | 'name' | 'tracks';

function compareText(a: string, b: string): number {
  const left = a.toLowerCase();
  const right = b.toLowerCase();
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

/** Only entries the main process minted a playback URL for can be played. */
export function hasPlaybackUrl(entry: { readonly playbackUrl?: string }): boolean {
  return typeof entry.playbackUrl === 'string' && entry.playbackUrl.length > 0;
}

function compareTrack(entry: { track: { title: string; artists: string[]; id: string } }): {
  title: string;
  artist: string;
  id: string;
} {
  return {
    title: entry.track.title,
    artist: entry.track.artists.join(', '),
    id: entry.track.id,
  };
}

export function sortFavorites(
  entries: readonly FavoriteWithPlayback[],
  mode: FavoriteSortMode = 'recent',
): FavoriteWithPlayback[] {
  const list = [...entries];
  if (mode === 'title') {
    return list.sort((a, b) => {
      const left = compareTrack(a);
      const right = compareTrack(b);
      return compareText(left.title, right.title) || compareText(left.id, right.id);
    });
  }
  if (mode === 'artist') {
    return list.sort((a, b) => {
      const left = compareTrack(a);
      const right = compareTrack(b);
      return (
        compareText(left.artist, right.artist) ||
        compareText(left.title, right.title) ||
        compareText(left.id, right.id)
      );
    });
  }
  return list.sort((a, b) => {
    const left = compareTrack(a);
    const right = compareTrack(b);
    return (
      compareText(b.favoritedAt, a.favoritedAt) ||
      compareText(left.title, right.title) ||
      compareText(left.id, right.id)
    );
  });
}

export function sortHistory(
  entries: readonly HistoryWithPlayback[],
  mode: HistorySortMode = 'recent',
): HistoryWithPlayback[] {
  const list = [...entries];
  if (mode === 'title') {
    return list.sort((a, b) => {
      const left = compareTrack(a);
      const right = compareTrack(b);
      return compareText(left.title, right.title) || compareText(a.id, b.id);
    });
  }
  if (mode === 'artist') {
    return list.sort((a, b) => {
      const left = compareTrack(a);
      const right = compareTrack(b);
      return (
        compareText(left.artist, right.artist) ||
        compareText(left.title, right.title) ||
        compareText(a.id, b.id)
      );
    });
  }
  return list.sort((a, b) => compareText(b.playedAt, a.playedAt) || compareText(a.id, b.id));
}

export function sortPlaylists(
  playlists: readonly Playlist[],
  mode: PlaylistSortMode = 'recent',
): Playlist[] {
  const list = [...playlists];
  if (mode === 'name') {
    return list.sort((a, b) => compareText(a.name, b.name) || compareText(a.id, b.id));
  }
  if (mode === 'tracks') {
    return list.sort(
      (a, b) =>
        b.trackCount - a.trackCount ||
        compareText(b.updatedAt, a.updatedAt) ||
        compareText(a.name, b.name) ||
        compareText(a.id, b.id),
    );
  }
  return list.sort(
    (a, b) =>
      compareText(b.updatedAt, a.updatedAt) ||
      compareText(a.name, b.name) ||
      compareText(a.id, b.id),
  );
}
