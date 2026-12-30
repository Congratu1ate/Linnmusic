import type { HistoryWithPlayback, LibraryOverview } from '@linnmusic/shared';

/** How many recent history entries the overview page shows by default. */
export const RECENT_HISTORY_LIMIT = 10;

export interface LibraryOverviewStat {
  key: 'localTracks' | 'favorites' | 'playlists';
  /** null while the local database is not ready (never a fake 0). */
  value: number | null;
}

export interface LibraryOverviewView {
  ready: boolean;
  localTracksCount: number;
  favoritesCount: number;
  playlistsCount: number;
  historyCount: number;
  stats: LibraryOverviewStat[];
  recentHistory: HistoryWithPlayback[];
}

/**
 * Pure view-model for the personal library overview.
 * Counts come straight from the real SQLite-backed LibraryOverview; recent
 * plays are the beginning of the real history list (already newest-first).
 * No data is synthesized when the database is not ready.
 */
export function buildLibraryOverviewView(
  overview: LibraryOverview | null,
  history: readonly HistoryWithPlayback[],
  recentLimit: number = RECENT_HISTORY_LIMIT,
): LibraryOverviewView {
  const ready = overview?.databaseReady === true;
  const localTracksCount = overview?.localTracksCount ?? 0;
  const favoritesCount = overview?.favoritesCount ?? 0;
  const playlistsCount = overview?.playlistsCount ?? 0;
  const historyCount = overview?.historyCount ?? 0;
  const limit = Number.isFinite(recentLimit)
    ? Math.max(0, Math.floor(recentLimit))
    : RECENT_HISTORY_LIMIT;
  return {
    ready,
    localTracksCount,
    favoritesCount,
    playlistsCount,
    historyCount,
    stats: [
      { key: 'localTracks', value: ready ? localTracksCount : null },
      { key: 'favorites', value: ready ? favoritesCount : null },
      { key: 'playlists', value: ready ? playlistsCount : null },
    ],
    recentHistory: ready ? history.slice(0, limit) : [],
  };
}
