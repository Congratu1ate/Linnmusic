import type { PlaybackEngineStatus } from '@linnmusic/shared';

export type MediaSessionPlaybackState = 'none' | 'paused' | 'playing';

export interface NormalizedMediaMetadata {
  readonly title: string;
  readonly artist: string;
  readonly album: string;
}

export interface MediaMetadataSource {
  readonly title?: unknown;
  readonly artists?: unknown;
  readonly album?: unknown;
}

export const MEDIA_SESSION_ACTION_NAMES = ['play', 'pause', 'previoustrack', 'nexttrack'] as const;

export type MediaSessionActionName = (typeof MEDIA_SESSION_ACTION_NAMES)[number];

const PLAYBACK_STATE_BY_ENGINE_STATUS: Record<PlaybackEngineStatus, MediaSessionPlaybackState> = {
  idle: 'none',
  loading: 'none',
  playing: 'playing',
  paused: 'paused',
  error: 'none',
};

function normalizeText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Normalizes a track for Media Session metadata. Missing/blank fields stay
 * empty strings — this helper never invents placeholder title/artist/album.
 */
export function normalizeMediaMetadata(
  track: MediaMetadataSource | null | undefined,
): NormalizedMediaMetadata {
  if (track === null || typeof track !== 'object') {
    return { title: '', artist: '', album: '' };
  }
  const artists = Array.isArray(track.artists)
    ? track.artists.map((artist) => normalizeText(artist)).filter((artist) => artist.length > 0)
    : [];
  return {
    title: normalizeText(track.title),
    artist: artists.join(', '),
    album: normalizeText(track.album),
  };
}

function isPlaybackEngineStatus(status: string): status is PlaybackEngineStatus {
  return status in PLAYBACK_STATE_BY_ENGINE_STATUS;
}

/**
 * Maps the player engine status to a Media Session playbackState.
 * Only 'playing' and 'paused' are active states; idle, loading, error and
 * unknown values map safely to 'none'.
 */
export function normalizePlaybackState(status: unknown): MediaSessionPlaybackState {
  if (typeof status !== 'string' || !isPlaybackEngineStatus(status)) return 'none';
  return PLAYBACK_STATE_BY_ENGINE_STATUS[status];
}
