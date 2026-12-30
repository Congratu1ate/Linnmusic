import { describe, expect, it } from 'vitest';
import type { PlatformAdapter, UnifiedTrack } from '@linnmusic/shared';
import { createSearchEngine } from '@linnmusic/search-engine';
import { SpotifyAdapter, type SpotifyAccessToken } from '@linnmusic/adapter-spotify';

const NOW = 1_800_000_000_000;

const VALID_TOKEN: SpotifyAccessToken = {
  accessToken: 'fake-access-token',
  expiresAtMs: NOW + 3_600_000,
};

interface FetchCall {
  url: string;
  init: { method?: string; headers?: Record<string, string> } | undefined;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockFetch(
  payload: unknown,
  status = 200,
): { fetchImpl: typeof fetch; calls: FetchCall[] } {
  const calls: FetchCall[] = [];
  const fetchImpl = (async (url: string, init?: FetchCall['init']) => {
    calls.push({ url, init });
    return jsonResponse(payload, status);
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

function spotifyTrackPayload(overrides: Record<string, unknown> = {}) {
  return {
    id: 'track-1',
    name: 'Official Test Track',
    artists: [{ name: 'Test Artist' }],
    album: { name: 'Test Album', images: [{ url: 'https://i.scdn.co/image/test' }] },
    duration_ms: 123456,
    external_urls: { spotify: 'https://open.spotify.com/track/track-1' },
    external_ids: { isrc: 'TEST12345678' },
    ...overrides,
  };
}

function searchPayload(items: unknown[], total = items.length) {
  return { tracks: { items, total, limit: 20, offset: 0 } };
}

function createAdapter(options: {
  clientId?: string;
  token?: SpotifyAccessToken | null;
  fetchImpl?: typeof fetch;
}): SpotifyAdapter {
  return new SpotifyAdapter({
    clientId: 'clientId' in options ? options.clientId : 'test-client-id',
    getAccessToken: async () => ('token' in options ? (options.token ?? null) : VALID_TOKEN),
    fetch: options.fetchImpl,
    now: () => NOW,
  });
}

describe('SpotifyAdapter', () => {
  it('calls the official search endpoint and maps track metadata', async () => {
    const { fetchImpl, calls } = mockFetch(searchPayload([spotifyTrackPayload()]));
    const adapter = createAdapter({ fetchImpl });
    expect(adapter.getCapabilities()).toMatchObject({
      searchTracks: true,
      searchArtists: false,
      searchAlbums: false,
      searchPlaylists: false,
      metadata: true,
      playback: false,
      oauth: false,
    });

    const result = await adapter.searchTracks('official test', {
      limit: 10,
      offset: 20,
      market: 'US',
    });

    expect(result.status).toBe('ok');
    expect(result.total).toBe(1);
    expect(result.items).toEqual([
      {
        id: 'spotify:track-1',
        title: 'Official Test Track',
        artists: ['Test Artist'],
        album: 'Test Album',
        coverUrl: 'https://i.scdn.co/image/test',
        durationMs: 123456,
        platform: 'spotify',
        platformTrackId: 'track-1',
        platformUrl: 'https://open.spotify.com/track/track-1',
        availability: 'external_only',
        isrc: 'TEST12345678',
      },
    ]);

    expect(calls).toHaveLength(1);
    const call = calls[0];
    const url = new URL(call?.url ?? '');
    expect(url.origin).toBe('https://api.spotify.com');
    expect(url.pathname).toBe('/v1/search');
    expect(url.searchParams.get('q')).toBe('official test');
    expect(url.searchParams.get('type')).toBe('track');
    expect(url.searchParams.get('limit')).toBe('10');
    expect(url.searchParams.get('offset')).toBe('20');
    expect(url.searchParams.get('market')).toBe('US');
    expect(call?.init?.headers?.Authorization).toBe('Bearer fake-access-token');
  });

  it('reports unavailable without client id or a valid token and never calls fetch', async () => {
    const { fetchImpl, calls } = mockFetch(searchPayload([]));

    const noClientId = createAdapter({ clientId: undefined, fetchImpl });
    expect(noClientId.getCapabilities().searchTracks).toBe(false);
    const noClientResult = await noClientId.searchTracks('test');
    expect(noClientResult).toMatchObject({ platform: 'spotify', status: 'unsupported', items: [] });

    const noToken = createAdapter({ token: null, fetchImpl });
    const noTokenResult = await noToken.searchTracks('test');
    expect(noTokenResult).toMatchObject({ platform: 'spotify', status: 'unauthorized', items: [] });

    const expiredToken = createAdapter({
      token: { accessToken: 'fake-expired-token', expiresAtMs: NOW - 1 },
      fetchImpl,
    });
    const expiredResult = await expiredToken.searchTracks('test');
    expect(expiredResult.status).toBe('unauthorized');

    expect(calls).toHaveLength(0);
  });

  it('maps 401 to unauthorized and 429/5xx to isolated error results', async () => {
    const unauthorized = createAdapter({ fetchImpl: mockFetch({}, 401).fetchImpl });
    const unauthorizedResult = await unauthorized.searchTracks('test');
    expect(unauthorizedResult).toMatchObject({
      platform: 'spotify',
      status: 'unauthorized',
      items: [],
    });
    expect(unauthorizedResult.errorMessage).toContain('401');

    const rateLimited = createAdapter({ fetchImpl: mockFetch({}, 429).fetchImpl });
    const rateLimitedResult = await rateLimited.searchTracks('test');
    expect(rateLimitedResult).toMatchObject({
      platform: 'spotify',
      status: 'error',
      items: [],
    });
    expect(rateLimitedResult.errorMessage).toContain('429');

    const serverError = createAdapter({ fetchImpl: mockFetch({}, 500).fetchImpl });
    const serverErrorResult = await serverError.searchTracks('test');
    expect(serverErrorResult.status).toBe('error');
    expect(serverErrorResult.errorMessage).toContain('500');
  });

  it('maps network failures and malformed responses to error results without throwing', async () => {
    const networkFailure = (async () => {
      throw new Error('socket hang up');
    }) as unknown as typeof fetch;
    const networkResult = await createAdapter({ fetchImpl: networkFailure }).searchTracks('test');
    expect(networkResult).toMatchObject({ platform: 'spotify', status: 'error', items: [] });
    expect(networkResult.errorMessage).toContain('socket hang up');

    const invalidJson = (async () =>
      new Response('not json', { status: 200 })) as unknown as typeof fetch;
    const invalidJsonResult = await createAdapter({ fetchImpl: invalidJson }).searchTracks('test');
    expect(invalidJsonResult.status).toBe('error');
    expect(invalidJsonResult.errorMessage).toContain('invalid JSON');

    const invalidPayload = (async () =>
      jsonResponse({ tracks: { items: 'nope' } })) as unknown as typeof fetch;
    const invalidPayloadResult = await createAdapter({ fetchImpl: invalidPayload }).searchTracks(
      'test',
    );
    expect(invalidPayloadResult.status).toBe('error');
    expect(invalidPayloadResult.errorMessage).toContain('invalid payload');
  });

  it('isolates Spotify failures inside search-engine aggregation', async () => {
    const spotify = createAdapter({ fetchImpl: mockFetch({}, 429).fetchImpl });
    const other: PlatformAdapter = {
      id: 'local',
      name: 'Local',
      getCapabilities: () => ({
        searchTracks: true,
        searchArtists: false,
        searchAlbums: false,
        searchPlaylists: false,
        metadata: true,
        playback: true,
        oauth: false,
      }),
      searchTracks: async (keyword: string) => ({
        platform: 'local',
        status: 'ok',
        items: [
          {
            id: 'local:1',
            title: keyword,
            artists: ['Artist'],
            platform: 'local',
            platformTrackId: '/music/1.mp3',
            availability: 'playable',
          } satisfies UnifiedTrack,
        ],
      }),
    };
    const engine = createSearchEngine({ now: () => new Date(NOW) });
    engine.registerAdapter(spotify);
    engine.registerAdapter(other);

    const result = await engine.search('test');
    expect(result.items.map((item) => item.id)).toEqual(['local:1']);
    expect(result.platformStatuses.find((status) => status.platform === 'spotify')).toMatchObject({
      status: 'error',
      count: 0,
    });
  });
});
