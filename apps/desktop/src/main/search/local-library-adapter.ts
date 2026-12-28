import type {
  LocalTrackMeta,
  PlatformAdapter,
  PlatformCapabilities,
  PlatformSearchResult,
  SearchOptions,
  UnifiedTrack,
} from '@linnmusic/shared';
import { fieldMatchScore, normalizeText, scoreTrackMatch } from '@linnmusic/search-engine';

/** Minimal read-only view of the local library index (SQLite in main). */
export interface LocalTrackSource {
  listLocalTracks(): LocalTrackMeta[];
}

const LOCAL_CAPABILITIES: PlatformCapabilities = {
  searchTracks: true,
  searchArtists: false,
  searchAlbums: false,
  searchPlaylists: false,
  metadata: true,
  playback: true,
  oauth: false,
};

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Map an indexed local track to the shared UnifiedTrack shape (metadata only). */
export function localTrackToUnified(track: LocalTrackMeta): UnifiedTrack {
  return {
    id: track.id,
    title: track.title,
    artists: track.artists.length > 0 ? track.artists : ['Unknown Artist'],
    ...(track.album ? { album: track.album } : {}),
    ...(track.durationMs !== undefined ? { durationMs: track.durationMs } : {}),
    platform: 'local',
    platformTrackId: track.filePath,
    availability: track.fileMissing ? 'unavailable' : 'playable',
  };
}

function matchesKeyword(track: LocalTrackMeta, normalizedKeyword: string): boolean {
  if (normalizeText(track.title).includes(normalizedKeyword)) return true;
  if (track.artists.some((artist) => normalizeText(artist).includes(normalizedKeyword))) {
    return true;
  }
  if (track.album && normalizeText(track.album).includes(normalizedKeyword)) return true;
  return false;
}

function scoreLocalTrack(track: LocalTrackMeta, keyword: string): number {
  const unified = localTrackToUnified(track);
  const titleArtistScore = scoreTrackMatch(unified, keyword);
  const albumScore = track.album ? fieldMatchScore(track.album, keyword) * 0.2 : 0;
  return titleArtistScore + albumScore;
}

/**
 * Read-only adapter over the main-process local library index.
 * It never accepts filesystem paths from the renderer: every result comes
 * from the already-indexed tracks returned by `source.listLocalTracks()`.
 */
export function createLocalLibraryAdapter(source: LocalTrackSource): PlatformAdapter {
  return {
    id: 'local',
    name: '本地音乐',
    getCapabilities: () => ({ ...LOCAL_CAPABILITIES }),
    async searchTracks(
      keyword: string,
      options: SearchOptions = {},
    ): Promise<PlatformSearchResult<UnifiedTrack>> {
      const normalizedKeyword = normalizeText(keyword);
      const all = source.listLocalTracks();
      const matched =
        normalizedKeyword.length === 0
          ? all
          : all.filter((track) => matchesKeyword(track, normalizedKeyword));
      const sorted = [...matched].sort((a, b) => {
        const byScore = scoreLocalTrack(b, keyword) - scoreLocalTrack(a, keyword);
        if (byScore !== 0) return byScore;
        return compareStrings(a.title, b.title) || compareStrings(a.id, b.id);
      });
      const offset = Math.max(0, Math.floor(options.offset ?? 0));
      const limit = Math.max(1, Math.min(50, Math.floor(options.limit ?? 20)));
      return {
        platform: 'local',
        status: 'ok',
        items: sorted.slice(offset, offset + limit).map(localTrackToUnified),
        total: matched.length,
      };
    },
  };
}
