import { describe, expect, it } from 'vitest';
import type { LocalTrackMeta } from '@linnmusic/shared';
import { createSearchEngine } from '@linnmusic/search-engine';
import {
  createLocalLibraryAdapter,
  localTrackToUnified,
} from '../../apps/desktop/src/main/search/local-library-adapter';

function localTrack(
  overrides: Partial<LocalTrackMeta> & { id: string; title: string },
): LocalTrackMeta {
  return {
    filePath: `C:/music/${overrides.id}.mp3`,
    artists: ['Artist'],
    format: 'mp3',
    fileMissing: false,
    addedAt: '2026-12-28T00:00:00.000Z',
    ...overrides,
  };
}

describe('local library search adapter', () => {
  it('searches indexed local tracks by normalized title, artist or album', async () => {
    const tracks = [
      localTrack({
        id: 'local:1',
        title: 'Love Story',
        artists: ['Taylor Swift'],
        album: 'Fearless',
      }),
      localTrack({ id: 'local:2', title: 'Hello World', artists: ['Singer'], album: 'Album' }),
      localTrack({
        id: 'local:3',
        title: 'Moon River',
        artists: ['The Artist'],
        album: 'Love Songs',
      }),
    ];
    const adapter = createLocalLibraryAdapter({ listLocalTracks: () => tracks });

    const byTitle = await adapter.searchTracks('love story');
    expect(byTitle.status).toBe('ok');
    expect(byTitle.items.map((item) => item.id)).toEqual(['local:1']);

    const byArtist = await adapter.searchTracks('TAYLOR');
    expect(byArtist.items.map((item) => item.id)).toEqual(['local:1']);

    const byAlbum = await adapter.searchTracks('love songs');
    expect(byAlbum.items.map((item) => item.id)).toEqual(['local:3']);
  });

  it('maps indexed metadata and marks missing files unavailable', async () => {
    const missing = localTrack({
      id: 'local:4',
      title: 'Missing Song',
      fileMissing: true,
      artists: [],
    });
    const adapter = createLocalLibraryAdapter({ listLocalTracks: () => [missing] });

    const result = await adapter.searchTracks('missing');
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      id: 'local:4',
      title: 'Missing Song',
      artists: ['Unknown Artist'],
      platform: 'local',
      platformTrackId: missing.filePath,
      availability: 'unavailable',
    });
    expect(localTrackToUnified(localTrack({ id: 'local:5', title: 'Playable' }))).toMatchObject({
      availability: 'playable',
      platform: 'local',
    });
  });

  it('applies limit/offset and reports total matches', async () => {
    const tracks = Array.from({ length: 5 }, (_, index) =>
      localTrack({ id: `local:${index}`, title: `Song ${index}`, artists: ['Artist'] }),
    );
    const adapter = createLocalLibraryAdapter({ listLocalTracks: () => tracks });

    const page = await adapter.searchTracks('song', { limit: 2, offset: 1 });
    expect(page.total).toBe(5);
    expect(page.items.map((item) => item.id)).toEqual(['local:1', 'local:2']);
  });

  it('reports honest capabilities for local search and playback', () => {
    const adapter = createLocalLibraryAdapter({ listLocalTracks: () => [] });
    expect(adapter.id).toBe('local');
    expect(adapter.getCapabilities()).toMatchObject({
      searchTracks: true,
      searchArtists: false,
      searchAlbums: false,
      searchPlaylists: false,
      metadata: true,
      playback: true,
      oauth: false,
    });
  });

  it('works through the search engine aggregation', async () => {
    const adapter = createLocalLibraryAdapter({
      listLocalTracks: () => [
        localTrack({ id: 'local:1', title: 'Love Story', artists: ['Taylor Swift'] }),
      ],
    });
    const engine = createSearchEngine({ now: () => new Date('2026-12-28T00:00:00.000Z') });
    engine.registerAdapter(adapter);

    const result = await engine.search('love');
    expect(result.items.map((item) => item.id)).toEqual(['local:1']);
    expect(result.platformStatuses).toEqual([{ platform: 'local', status: 'ok', count: 1 }]);
  });
});
