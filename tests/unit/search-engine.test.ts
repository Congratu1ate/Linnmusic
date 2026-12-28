import { describe, expect, it } from 'vitest';
import type {
  PlatformAdapter,
  PlatformCapabilities,
  PlatformSearchResult,
  SearchOptions,
  UnifiedTrack,
} from '@linnmusic/shared';
import {
  createSearchEngine,
  defaultPlatformWeight,
  fieldMatchScore,
  normalizeText,
  trackGroupKey,
  type SearchEngine,
} from '@linnmusic/search-engine';

const FIXED_NOW = new Date('2026-12-28T00:00:00.000Z');

function caps(searchTracks = true): PlatformCapabilities {
  return {
    searchTracks,
    searchArtists: false,
    searchAlbums: false,
    searchPlaylists: false,
    metadata: false,
    playback: false,
    oauth: false,
  };
}

function track(
  platform: string,
  id: string,
  title: string,
  artists: string[] = ['Artist'],
): UnifiedTrack {
  return {
    id: `${platform}:${id}`,
    title,
    artists,
    platform,
    platformTrackId: id,
    availability: 'playable',
  };
}

interface FakeAdapterConfig {
  id: string;
  search: (
    keyword: string,
    options?: SearchOptions,
  ) => PlatformSearchResult<UnifiedTrack> | Promise<PlatformSearchResult<UnifiedTrack>>;
  capabilities?: PlatformCapabilities;
}

function fakeAdapter(config: FakeAdapterConfig): {
  adapter: PlatformAdapter;
  calls: Array<{ keyword: string; options?: SearchOptions }>;
} {
  const calls: Array<{ keyword: string; options?: SearchOptions }> = [];
  const adapter: PlatformAdapter = {
    id: config.id,
    name: config.id,
    getCapabilities: () => config.capabilities ?? caps(),
    searchTracks: (keyword, options) => {
      calls.push({ keyword, ...(options !== undefined ? { options } : {}) });
      return Promise.resolve(config.search(keyword, options));
    },
  };
  return { adapter, calls };
}

function ok(platform: string, items: UnifiedTrack[]): PlatformSearchResult<UnifiedTrack> {
  return { platform, status: 'ok', items };
}

function engineWith(...adapters: PlatformAdapter[]): SearchEngine {
  const engine = createSearchEngine({ timeoutMs: 200, now: () => FIXED_NOW });
  for (const adapter of adapters) engine.registerAdapter(adapter);
  return engine;
}

async function waitFor(predicate: () => boolean, timeoutMs = 500): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error('Condition not met in time');
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
}

describe('DefaultSearchEngine aggregation', () => {
  it('aggregates results from all adapters and reports per-platform statuses', async () => {
    const spotify = fakeAdapter({
      id: 'spotify',
      search: () => ok('spotify', [track('spotify', '1', 'Song A', ['Singer'])]),
    });
    const apple = fakeAdapter({
      id: 'apple-music',
      search: () => ok('apple-music', [track('apple-music', '2', 'Song B', ['Other'])]),
    });
    const engine = engineWith(spotify.adapter, apple.adapter);

    const result = await engine.search('song');
    expect(result.keyword).toBe('song');
    expect(result.items.map((item) => item.id).sort()).toEqual(['apple-music:2', 'spotify:1']);
    expect(result.total).toBe(2);
    expect(result.offset).toBe(0);
    expect(result.limit).toBe(20);
    expect(result.hasMore).toBe(false);
    expect(result.executedAt).toBe(FIXED_NOW.toISOString());
    expect(result.platformStatuses).toEqual([
      { platform: 'spotify', status: 'ok', count: 1 },
      { platform: 'apple-music', status: 'ok', count: 1 },
    ]);
  });

  it('dispatches adapter searches in parallel', async () => {
    let releaseSlow: (result: PlatformSearchResult<UnifiedTrack>) => void = () => undefined;
    let slowStarted = false;
    const slow = fakeAdapter({
      id: 'spotify',
      search: () => {
        slowStarted = true;
        return new Promise<PlatformSearchResult<UnifiedTrack>>((resolve) => {
          releaseSlow = resolve;
        });
      },
    });
    const fast = fakeAdapter({
      id: 'apple-music',
      search: () => ok('apple-music', [track('apple-music', '1', 'Song', ['A'])]),
    });
    const engine = createSearchEngine({ timeoutMs: 2000, now: () => FIXED_NOW });
    engine.registerAdapter(slow.adapter);
    engine.registerAdapter(fast.adapter);

    const pending = engine.search('song');
    // Both adapters must have been invoked before the slow one resolves.
    await waitFor(() => slowStarted && fast.calls.length === 1);
    releaseSlow(ok('spotify', []));
    const result = await pending;
    expect(result.platformStatuses.map((status) => status.platform)).toEqual([
      'spotify',
      'apple-music',
    ]);
  });

  it('isolates a timed-out adapter while keeping other results', async () => {
    const slow = fakeAdapter({
      id: 'spotify',
      search: () => new Promise<PlatformSearchResult<UnifiedTrack>>(() => undefined),
    });
    const fast = fakeAdapter({
      id: 'apple-music',
      search: () => ok('apple-music', [track('apple-music', '1', 'Hit Song', ['Singer'])]),
    });
    const engine = createSearchEngine({ timeoutMs: 20, now: () => FIXED_NOW });
    engine.registerAdapter(slow.adapter);
    engine.registerAdapter(fast.adapter);

    const result = await engine.search('song');
    expect(result.items.map((item) => item.id)).toEqual(['apple-music:1']);
    expect(result.platformStatuses).toEqual([
      {
        platform: 'spotify',
        status: 'timeout',
        count: 0,
        errorMessage: 'Search timed out after 20ms.',
      },
      { platform: 'apple-music', status: 'ok', count: 1 },
    ]);
  });

  it('isolates synchronous throws and rejected adapter calls', async () => {
    const throwing = fakeAdapter({
      id: 'spotify',
      search: () => {
        throw new Error('sync boom');
      },
    });
    const rejecting = fakeAdapter({
      id: 'netease',
      search: () => Promise.reject(new Error('network down')),
    });
    const healthy = fakeAdapter({
      id: 'apple-music',
      search: () => ok('apple-music', [track('apple-music', '1', 'Hit Song', ['Singer'])]),
    });
    const engine = engineWith(throwing.adapter, rejecting.adapter, healthy.adapter);

    const result = await engine.search('song');
    expect(result.items.map((item) => item.id)).toEqual(['apple-music:1']);
    expect(result.platformStatuses).toEqual([
      { platform: 'spotify', status: 'error', count: 0, errorMessage: 'sync boom' },
      { platform: 'netease', status: 'error', count: 0, errorMessage: 'network down' },
      { platform: 'apple-music', status: 'ok', count: 1 },
    ]);
  });

  it('marks adapters without search capability as unsupported and does not call them', async () => {
    const disabled = fakeAdapter({
      id: 'spotify',
      capabilities: caps(false),
      search: () => ok('spotify', [track('spotify', '1', 'Hit Song', ['Singer'])]),
    });
    const enabled = fakeAdapter({
      id: 'apple-music',
      search: () => ok('apple-music', [track('apple-music', '2', 'Song Two', ['Singer'])]),
    });
    const engine = engineWith(disabled.adapter, enabled.adapter);

    const result = await engine.search('song');
    expect(disabled.calls).toHaveLength(0);
    expect(result.platformStatuses).toEqual([
      {
        platform: 'spotify',
        status: 'unsupported',
        count: 0,
        errorMessage: 'spotify adapter search is not enabled.',
      },
      { platform: 'apple-music', status: 'ok', count: 1 },
    ]);
    expect(result.items.map((item) => item.id)).toEqual(['apple-music:2']);
  });

  it('deduplicates the same normalized title + artists and keeps all platform sources', async () => {
    const spotify = fakeAdapter({
      id: 'spotify',
      search: () =>
        ok('spotify', [
          track('spotify', '1', 'Hello, World!', ['The Artist']),
          track('spotify', '2', 'Different Song', ['Someone']),
        ]),
    });
    const apple = fakeAdapter({
      id: 'apple-music',
      search: () => ok('apple-music', [track('apple-music', '9', 'hello world', ['the artist'])]),
    });
    const engine = engineWith(spotify.adapter, apple.adapter);

    const result = await engine.search('hello');
    expect(result.total).toBe(2);
    expect(result.items).toHaveLength(2);
    const group = result.groups.find((candidate) =>
      candidate.sources.some((source) => source.id === 'spotify:1'),
    );
    expect(group?.platforms.slice().sort()).toEqual(['apple-music', 'spotify']);
    expect(group?.sources.map((source) => source.id).sort()).toEqual([
      'apple-music:9',
      'spotify:1',
    ]);
    expect(group?.sources).toHaveLength(2);
  });

  it('ranks a better title match above a higher platform weight', async () => {
    const spotify = fakeAdapter({
      id: 'spotify',
      search: () => ok('spotify', [track('spotify', '1', 'A Song', ['Nobody'])]),
    });
    const kugou = fakeAdapter({
      id: 'kugou',
      search: () => ok('kugou', [track('kugou', '2', 'Song', ['Nobody'])]),
    });
    const engine = engineWith(spotify.adapter, kugou.adapter);

    const result = await engine.search('song');
    expect(result.items.map((item) => item.id)).toEqual(['kugou:2', 'spotify:1']);
  });

  it('uses platform weight as a tie-breaker and counts artist matches', async () => {
    const spotify = fakeAdapter({
      id: 'spotify',
      search: () => ok('spotify', [track('spotify', '1', 'Song', ['Nobody'])]),
    });
    const kugou = fakeAdapter({
      id: 'kugou',
      search: () => ok('kugou', [track('kugou', '2', 'Song', ['Other'])]),
    });
    const apple = fakeAdapter({
      id: 'apple-music',
      search: () => ok('apple-music', [track('apple-music', '3', 'Whatever', ['Song Singer'])]),
    });
    const engine = engineWith(spotify.adapter, kugou.adapter, apple.adapter);

    const result = await engine.search('song');
    expect(result.items.map((item) => item.id)).toEqual(['spotify:1', 'kugou:2', 'apple-music:3']);
  });

  it('merges pages across adapters and passes the fetch window to adapters', async () => {
    const spotify = fakeAdapter({
      id: 'spotify',
      search: () =>
        ok(
          'spotify',
          ['Song A', 'Song B', 'Song C'].map((title, index) =>
            track('spotify', `s${index}`, title, ['Artist']),
          ),
        ),
    });
    const apple = fakeAdapter({
      id: 'apple-music',
      search: () =>
        ok(
          'apple-music',
          ['Song D', 'Song E', 'Song F'].map((title, index) =>
            track('apple-music', `a${index}`, title, ['Artist']),
          ),
        ),
    });
    const engine = engineWith(spotify.adapter, apple.adapter);

    const first = await engine.search('song', { limit: 2, market: 'US' });
    expect(first.items.map((item) => item.title)).toEqual(['Song A', 'Song B']);
    expect(first.total).toBe(6);
    expect(first.hasMore).toBe(true);
    expect(spotify.calls[0]?.options).toEqual({ limit: 2, offset: 0, market: 'US' });
    expect(apple.calls[0]?.options).toEqual({ limit: 2, offset: 0, market: 'US' });

    const second = await engine.search('song', { limit: 2, offset: 2 });
    expect(second.items.map((item) => item.title)).toEqual(['Song C', 'Song D']);
    expect(second.offset).toBe(2);
    expect(second.hasMore).toBe(true);
    expect(spotify.calls[1]?.options).toEqual({ limit: 4, offset: 0 });

    const third = await engine.search('song', { limit: 2, offset: 4 });
    expect(third.items.map((item) => item.title)).toEqual(['Song E', 'Song F']);
    expect(third.hasMore).toBe(false);
  });

  it('only queries adapters selected by options.platforms and ignores unknown ids', async () => {
    const spotify = fakeAdapter({
      id: 'spotify',
      search: () => ok('spotify', [track('spotify', '1', 'Song', ['A'])]),
    });
    const apple = fakeAdapter({
      id: 'apple-music',
      search: () => ok('apple-music', [track('apple-music', '2', 'Song', ['A'])]),
    });
    const engine = engineWith(spotify.adapter, apple.adapter);

    const result = await engine.search('song', { platforms: ['apple-music', 'missing'] });
    expect(spotify.calls).toHaveLength(0);
    expect(apple.calls).toHaveLength(1);
    expect(result.platformStatuses.map((status) => status.platform)).toEqual(['apple-music']);
    expect(result.items.map((item) => item.id)).toEqual(['apple-music:2']);
  });

  it('replaces an adapter registered under the same platform id', async () => {
    const first = fakeAdapter({
      id: 'spotify',
      search: () => ok('spotify', [track('spotify', '1', 'Old Song', ['A'])]),
    });
    const second = fakeAdapter({
      id: 'spotify',
      search: () => ok('spotify', [track('spotify', '2', 'New Song', ['A'])]),
    });
    const engine = engineWith(first.adapter);
    engine.registerAdapter(second.adapter);

    expect(engine.listAdapters()).toHaveLength(1);
    const result = await engine.search('new');
    expect(first.calls).toHaveLength(0);
    expect(result.items.map((item) => item.id)).toEqual(['spotify:2']);
  });

  it('returns an empty result without calling adapters when the keyword is empty', async () => {
    const spotify = fakeAdapter({
      id: 'spotify',
      search: () => ok('spotify', [track('spotify', '1', 'Song', ['A'])]),
    });
    const engine = engineWith(spotify.adapter);

    const result = await engine.search('   ');
    expect(spotify.calls).toHaveLength(0);
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.hasMore).toBe(false);
    expect(result.platformStatuses).toEqual([
      {
        platform: 'spotify',
        status: 'error',
        count: 0,
        errorMessage: 'Search keyword is empty.',
      },
    ]);
  });
});

describe('search normalization and relevance helpers', () => {
  it('normalizes case, full-width characters, punctuation and artist order', () => {
    expect(normalizeText('  Ｈｅｌｌｏ，　ＷＯＲＬＤ！ ')).toBe('hello world');
    expect(trackGroupKey('Song', ['B', 'A'])).toBe(trackGroupKey('song!', ['A', 'B']));
    expect(fieldMatchScore('Hello World', 'hello')).toBe(0.9);
    expect(fieldMatchScore('Hello World', 'world')).toBe(0.75);
    expect(fieldMatchScore('Hello World', 'hello world')).toBe(1);
  });

  it('derives default platform weights from priority and keeps an unknown fallback', () => {
    expect(defaultPlatformWeight('spotify')).toBe(1);
    expect(defaultPlatformWeight('kugou')).toBe(0.8);
    expect(defaultPlatformWeight('missing-platform')).toBe(0.5);
  });
});
