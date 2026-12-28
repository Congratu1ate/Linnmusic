import { describe, expect, it } from 'vitest';
import {
  ALLOWED_IPC_CHANNELS,
  AppError,
  createInitialPlayerState,
  createUnverifiedCapabilities,
  IPC_CHANNELS,
  PLATFORM_DESCRIPTORS,
  UnifiedTrackSchema,
} from '@linnmusic/shared';
import { SpotifyAdapter } from '@linnmusic/adapter-spotify';
import { AppleMusicAdapter } from '@linnmusic/adapter-apple-music';
import { QQMusicAdapter } from '@linnmusic/adapter-qq-music';
import { NetEaseAdapter } from '@linnmusic/adapter-netease';
import { KugouAdapter } from '@linnmusic/adapter-kugou';

describe('Shared contracts', () => {
  it('validates UnifiedTrack schema with required and optional fields', () => {
    const parsed = UnifiedTrackSchema.safeParse({
      id: 'spotify:123',
      title: 'Example Track',
      artists: ['Artist A'],
      album: 'Album A',
      durationMs: 215000,
      platform: 'spotify',
      platformTrackId: '123',
      platformUrl: 'https://open.spotify.com/track/123',
      availability: 'external_only',
      isrc: 'USRC17607839',
    });

    expect(parsed.success).toBe(true);
  });

  it('rejects empty UnifiedTrack artists or invalid availability', () => {
    const parsed = UnifiedTrackSchema.safeParse({
      id: 'spotify:123',
      title: 'Example Track',
      artists: [],
      platform: 'spotify',
      platformTrackId: '123',
      availability: 'hacked_stream',
    });

    expect(parsed.success).toBe(false);
  });

  it('defines whitelisted IPC channels across all core domains', () => {
    expect(ALLOWED_IPC_CHANNELS.size).toBe(Object.keys(IPC_CHANNELS).length);
    expect(ALLOWED_IPC_CHANNELS.has('system:getInfo')).toBe(true);
    expect(ALLOWED_IPC_CHANNELS.has('settings:update')).toBe(true);
    expect(ALLOWED_IPC_CHANNELS.has('search:query')).toBe(true);
    expect(ALLOWED_IPC_CHANNELS.has('player:getState')).toBe(true);
    expect(ALLOWED_IPC_CHANNELS.has('library:getOverview')).toBe(true);
    expect(ALLOWED_IPC_CHANNELS.has('platform:listCapabilities')).toBe(true);
  });

  it('creates honest unverified capabilities and idle player state', () => {
    expect(createUnverifiedCapabilities()).toEqual({
      searchTracks: false,
      searchArtists: false,
      searchAlbums: false,
      searchPlaylists: false,
      metadata: false,
      playback: false,
      oauth: false,
    });

    const playerState = createInitialPlayerState();
    expect(playerState.status).toBe('idle');
    expect(playerState.currentTrack).toBeNull();
    expect(playerState.queueLength).toBe(0);
    expect(PLATFORM_DESCRIPTORS.length).toBeGreaterThanOrEqual(5);
  });

  it('serializes AppError safely', () => {
    const error = new AppError('NOT_IMPLEMENTED', 'Pending M2', { module: 'search-engine' });
    expect(error.toJSON()).toEqual({
      code: 'NOT_IMPLEMENTED',
      message: 'Pending M2',
      details: { module: 'search-engine' },
    });
  });

  it('keeps M0 platform adapter stubs unverified without fake search results', async () => {
    const adapters = [
      new SpotifyAdapter(),
      new AppleMusicAdapter(),
      new QQMusicAdapter(),
      new NetEaseAdapter(),
      new KugouAdapter(),
    ];

    for (const adapter of adapters) {
      expect(adapter.getCapabilities()).toEqual(createUnverifiedCapabilities());
      const res = await adapter.searchTracks('test');
      expect(res.status).toBe('unsupported');
      expect(res.items).toEqual([]);
    }
  });
});
