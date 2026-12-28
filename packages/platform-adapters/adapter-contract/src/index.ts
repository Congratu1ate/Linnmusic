import {
  createUnverifiedCapabilities,
  type PlatformAdapter,
  type PlatformCapabilities,
  type PlatformId,
  type PlatformSearchResult,
  type SearchOptions,
  type UnifiedTrack,
} from '@linnmusic/shared';

export type {
  PlatformAdapter,
  PlatformCapabilities,
  PlatformId,
  PlatformSearchResult,
  SearchOptions,
};

/**
 * Base class for music platform adapters (owned by DeepSeek Harness).
 * Default capabilities are explicitly false until official API verification passes.
 */
export abstract class BasePlatformAdapter implements PlatformAdapter {
  abstract readonly id: PlatformId;
  abstract readonly name: string;

  getCapabilities(): PlatformCapabilities {
    return createUnverifiedCapabilities();
  }

  async searchTracks(
    _keyword: string,
    _options?: SearchOptions,
  ): Promise<PlatformSearchResult<UnifiedTrack>> {
    return {
      platform: this.id,
      status: 'unsupported',
      items: [],
      errorMessage: `${this.name} adapter search is not verified or enabled yet.`,
    };
  }
}
