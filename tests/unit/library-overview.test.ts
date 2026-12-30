import { describe, expect, it } from 'vitest';
import type { HistoryWithPlayback, LibraryOverview } from '@linnmusic/shared';
import {
  buildLibraryOverviewView,
  RECENT_HISTORY_LIMIT,
} from '../../apps/desktop/src/renderer/src/services/library-overview';

function overview(overrides: Partial<LibraryOverview> = {}): LibraryOverview {
  return {
    favoritesCount: 2,
    playlistsCount: 3,
    localTracksCount: 4,
    historyCount: 5,
    databaseReady: true,
    ...overrides,
  };
}

function historyEntry(id: string): HistoryWithPlayback {
  return {
    id,
    track: {
      id: `local:${id}`,
      title: `Song ${id}`,
      artists: ['Artist'],
      platform: 'local',
      platformTrackId: `/music/${id}.mp3`,
      availability: 'playable',
    },
    playedAt: '2026-12-28T00:00:00.000Z',
  };
}

describe('library overview view model', () => {
  it('maps real overview counts and limits recent history', () => {
    const entries = Array.from({ length: RECENT_HISTORY_LIMIT + 3 }, (_, index) =>
      historyEntry(String(index)),
    );
    const view = buildLibraryOverviewView(overview(), entries);

    expect(view.ready).toBe(true);
    expect(view.localTracksCount).toBe(4);
    expect(view.favoritesCount).toBe(2);
    expect(view.playlistsCount).toBe(3);
    expect(view.historyCount).toBe(5);
    expect(view.stats).toEqual([
      { key: 'localTracks', value: 4 },
      { key: 'favorites', value: 2 },
      { key: 'playlists', value: 3 },
    ]);
    expect(view.recentHistory).toHaveLength(RECENT_HISTORY_LIMIT);
    expect(view.recentHistory[0]?.id).toBe('0');
  });

  it('keeps zero counts and an empty recent list honest', () => {
    const view = buildLibraryOverviewView(
      overview({
        favoritesCount: 0,
        playlistsCount: 0,
        localTracksCount: 0,
        historyCount: 0,
      }),
      [],
    );
    expect(view.ready).toBe(true);
    expect(view.stats.map((stat) => stat.value)).toEqual([0, 0, 0]);
    expect(view.recentHistory).toEqual([]);
  });

  it('exposes unavailable values when the database is not ready or overview is missing', () => {
    const withHistory = [historyEntry('1')];

    const notReady = buildLibraryOverviewView(overview({ databaseReady: false }), withHistory);
    expect(notReady.ready).toBe(false);
    expect(notReady.stats.map((stat) => stat.value)).toEqual([null, null, null]);
    expect(notReady.recentHistory).toEqual([]);

    const missing = buildLibraryOverviewView(null, withHistory);
    expect(missing.ready).toBe(false);
    expect(missing.stats.every((stat) => stat.value === null)).toBe(true);
    expect(missing.recentHistory).toEqual([]);
  });

  it('supports an explicit recent-history limit', () => {
    const entries = [historyEntry('1'), historyEntry('2'), historyEntry('3')];
    expect(
      buildLibraryOverviewView(overview(), entries, 2).recentHistory.map((entry) => entry.id),
    ).toEqual(['1', '2']);
    expect(buildLibraryOverviewView(overview(), entries, 0).recentHistory).toEqual([]);
  });
});
