import type { AggregatedSearchResponse, PlatformAdapter, SearchOptions } from '@linnmusic/shared';

export interface SearchEngine {
  registerAdapter(adapter: PlatformAdapter): void;
  listAdapters(): readonly PlatformAdapter[];
  search(keyword: string, options?: SearchOptions): Promise<AggregatedSearchResponse>;
}

export const SEARCH_ENGINE_MODULE_INFO = {
  packageName: '@linnmusic/search-engine',
  owner: 'DeepSeek Harness',
  targetMilestone: 'M2',
} as const;
