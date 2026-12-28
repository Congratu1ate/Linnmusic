import { BasePlatformAdapter } from '@linnmusic/adapter-contract';
import type {
  PlatformCapabilities,
  PlatformSearchResult,
  SearchOptions,
  UnifiedTrack,
} from '@linnmusic/shared';

/** Official Spotify Web API search endpoint (the only network target of this adapter). */
export const SPOTIFY_SEARCH_ENDPOINT = 'https://api.spotify.com/v1/search';

export interface SpotifyAccessToken {
  readonly accessToken: string;
  /** Epoch milliseconds when the access token expires. */
  readonly expiresAtMs: number;
}

/** Main-process-only token provider; null means the user has not authorized yet. */
export type SpotifyTokenProvider = () => Promise<SpotifyAccessToken | null>;

export interface SpotifyAdapterOptions {
  /** Public PKCE client id, read by the main process only. Never a secret. */
  clientId?: string;
  /** Token provider (PKCE result). Kept in/main by the main process, never the renderer. */
  getAccessToken?: SpotifyTokenProvider;
  /** Injectable fetch for tests; defaults to the runtime global fetch. */
  fetch?: typeof fetch;
  /** Injectable clock for token expiry handling/tests. */
  now?: () => number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asNonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function mapSpotifyTrack(raw: unknown): UnifiedTrack | null {
  if (!isRecord(raw)) return null;
  const id = asNonEmptyString(raw.id);
  const title = asNonEmptyString(raw.name);
  if (!id || !title) return null;

  const rawArtists = Array.isArray(raw.artists) ? raw.artists : [];
  const artists = rawArtists
    .map((artist) => (isRecord(artist) ? asNonEmptyString(artist.name) : undefined))
    .filter((name): name is string => name !== undefined);
  if (artists.length === 0) {
    artists.push('Unknown Artist');
  }

  const albumRaw = isRecord(raw.album) ? raw.album : undefined;
  const album = albumRaw ? asNonEmptyString(albumRaw.name) : undefined;
  const images = albumRaw && Array.isArray(albumRaw.images) ? albumRaw.images : [];
  const coverUrl = images
    .map((image) => (isRecord(image) ? asNonEmptyString(image.url) : undefined))
    .find((url): url is string => url !== undefined);

  const externalUrls = isRecord(raw.external_urls) ? raw.external_urls : undefined;
  const platformUrl = externalUrls ? asNonEmptyString(externalUrls.spotify) : undefined;
  const externalIds = isRecord(raw.external_ids) ? raw.external_ids : undefined;
  const isrc = externalIds ? asNonEmptyString(externalIds.isrc) : undefined;
  const durationMs =
    typeof raw.duration_ms === 'number' && Number.isFinite(raw.duration_ms) && raw.duration_ms >= 0
      ? Math.round(raw.duration_ms)
      : undefined;

  return {
    id: `spotify:${id}`,
    title,
    artists,
    ...(album ? { album } : {}),
    ...(coverUrl ? { coverUrl } : {}),
    ...(durationMs !== undefined ? { durationMs } : {}),
    platform: 'spotify',
    platformTrackId: id,
    ...(platformUrl ? { platformUrl } : {}),
    // In-app Spotify playback is not implemented by this search adapter;
    // results point at the official Spotify page when available.
    availability: platformUrl ? 'external_only' : 'unknown',
    ...(isrc ? { isrc } : {}),
  };
}

/**
 * Spotify official Web API search adapter.
 *
 * Design notes:
 * - Uses the official `GET /v1/search?type=track` endpoint only.
 * - PKCE: the client id is public and read by the main process; no client
 *   secret is ever used/hardcoded. Access tokens come from the injected
 *   main-process token provider and are sent only in the Authorization header.
 * - Without a client id or without a valid access token this adapter reports
 *   itself unavailable and performs no network request.
 * - HTTP 401/429 and network failures are returned as result statuses, never
 *   thrown, so the aggregating search engine can isolate this platform.
 */
export class SpotifyAdapter extends BasePlatformAdapter {
  readonly id = 'spotify' as const;
  readonly name = 'Spotify';

  private readonly clientId: string | undefined;
  private readonly getAccessToken: SpotifyTokenProvider | undefined;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;

  constructor(options: SpotifyAdapterOptions = {}) {
    super();
    const trimmedClientId = options.clientId?.trim();
    this.clientId = trimmedClientId && trimmedClientId.length > 0 ? trimmedClientId : undefined;
    this.getAccessToken = options.getAccessToken;
    this.fetchImpl = options.fetch ?? fetch;
    this.now = options.now ?? (() => Date.now());
  }

  override getCapabilities(): PlatformCapabilities {
    const configured = this.clientId !== undefined && this.getAccessToken !== undefined;
    return {
      searchTracks: configured,
      searchArtists: false,
      searchAlbums: false,
      searchPlaylists: false,
      metadata: configured,
      playback: false,
      oauth: false,
    };
  }

  override async searchTracks(
    keyword: string,
    options: SearchOptions = {},
  ): Promise<PlatformSearchResult<UnifiedTrack>> {
    const query = keyword.trim();
    if (query.length === 0) {
      return {
        platform: 'spotify',
        status: 'error',
        items: [],
        errorMessage: 'Spotify search keyword is empty.',
      };
    }
    if (this.clientId === undefined) {
      return {
        platform: 'spotify',
        status: 'unsupported',
        items: [],
        errorMessage: 'Spotify client id is not configured.',
      };
    }
    if (this.getAccessToken === undefined) {
      return {
        platform: 'spotify',
        status: 'unauthorized',
        items: [],
        errorMessage: 'Spotify authorization is required (PKCE).',
      };
    }

    let token: SpotifyAccessToken | null;
    try {
      token = await this.getAccessToken();
    } catch {
      return {
        platform: 'spotify',
        status: 'error',
        items: [],
        errorMessage: 'Spotify token provider failed.',
      };
    }
    if (!token || token.accessToken.trim().length === 0 || token.expiresAtMs <= this.now()) {
      return {
        platform: 'spotify',
        status: 'unauthorized',
        items: [],
        errorMessage: 'Spotify authorization is required (PKCE).',
      };
    }

    const limit = Math.max(1, Math.min(50, Math.floor(options.limit ?? 20)));
    const offset = Math.max(0, Math.floor(options.offset ?? 0));
    const params = new URLSearchParams({
      q: query,
      type: 'track',
      limit: String(limit),
      offset: String(offset),
    });
    if (options.market) {
      params.set('market', options.market);
    }

    let response: Awaited<ReturnType<typeof fetch>>;
    try {
      response = await this.fetchImpl(`${SPOTIFY_SEARCH_ENDPOINT}?${params.toString()}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token.accessToken}`,
          Accept: 'application/json',
        },
      });
    } catch (error) {
      const detail =
        error instanceof Error && error.message.trim().length > 0 ? `: ${error.message}` : '';
      return {
        platform: 'spotify',
        status: 'error',
        items: [],
        errorMessage: `Spotify search request failed${detail}.`,
      };
    }

    if (response.status === 401) {
      return {
        platform: 'spotify',
        status: 'unauthorized',
        items: [],
        errorMessage: 'Spotify authorization failed (HTTP 401).',
      };
    }
    if (response.status === 429) {
      return {
        platform: 'spotify',
        status: 'error',
        items: [],
        errorMessage: 'Spotify rate limit exceeded (HTTP 429).',
      };
    }
    if (!response.ok) {
      return {
        platform: 'spotify',
        status: 'error',
        items: [],
        errorMessage: `Spotify search failed (HTTP ${response.status}).`,
      };
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return {
        platform: 'spotify',
        status: 'error',
        items: [],
        errorMessage: 'Spotify search returned invalid JSON.',
      };
    }
    if (!isRecord(payload)) {
      return {
        platform: 'spotify',
        status: 'error',
        items: [],
        errorMessage: 'Spotify search returned an invalid payload.',
      };
    }
    const tracksRaw = payload.tracks;
    if (!isRecord(tracksRaw) || !Array.isArray(tracksRaw.items)) {
      return {
        platform: 'spotify',
        status: 'error',
        items: [],
        errorMessage: 'Spotify search returned an invalid payload.',
      };
    }
    const items = tracksRaw.items
      .map(mapSpotifyTrack)
      .filter((item): item is UnifiedTrack => item !== null);
    const totalRaw = tracksRaw.total;
    const total =
      typeof totalRaw === 'number' && Number.isFinite(totalRaw)
        ? Math.max(0, Math.floor(totalRaw))
        : undefined;

    return {
      platform: 'spotify',
      status: 'ok',
      items,
      ...(total !== undefined ? { total } : {}),
    };
  }
}
