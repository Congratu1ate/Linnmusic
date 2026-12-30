import type {
  AggregatedSearchResponse,
  PlatformAdapter,
  PlatformCapabilities,
  PlatformId,
  PlatformSearchResult,
  SearchOptions,
  UnifiedTrack,
} from '@linnmusic/shared';
import { trackGroupKey } from './normalize';
import { defaultPlatformWeight, scoreRelevance } from './ranking';

/** One deduplicated song: representative track plus every platform source. */
export interface AggregatedSearchGroup {
  /** Highest-ranked source; used as the representative track. */
  track: UnifiedTrack;
  /** Distinct platform sources merged into this group (best-ranked first). */
  sources: UnifiedTrack[];
  /** Distinct platforms represented, in source order. */
  platforms: PlatformId[];
  /** Best relevance score among the group's sources. */
  score: number;
}

/**
 * Engine result: the shared AggregatedSearchResponse contract plus
 * multi-platform sources and global pagination metadata.
 */
export interface SearchEngineResult extends AggregatedSearchResponse {
  /** Deduplicated groups on the current page; mirrors `items`. */
  groups: AggregatedSearchGroup[];
  offset: number;
  limit: number;
  /** Size of the deduplicated merged pool fetched for this request. */
  total: number;
  hasMore: boolean;
}

export interface SearchEngine {
  registerAdapter(adapter: PlatformAdapter): void;
  listAdapters(): readonly PlatformAdapter[];
  search(keyword: string, options?: SearchOptions): Promise<SearchEngineResult>;
}

export interface SearchEngineConfig {
  /** Per-adapter timeout in milliseconds. Default 5000. */
  timeoutMs?: number;
  /** Per-platform relevance weights; defaults derive from platform priority. */
  platformWeights?: Partial<Record<PlatformId, number>>;
  /** Default page size when options.limit is omitted. Default 20. */
  defaultLimit?: number;
  /** Injectable clock for deterministic tests. */
  now?: () => Date;
}

const DEFAULT_TIMEOUT_MS = 5_000;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const EMPTY_KEYWORD_MESSAGE = 'Search keyword is empty.';

interface SourcedTrack {
  track: UnifiedTrack;
  score: number;
  weight: number;
  order: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function describeError(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'Adapter search failed.';
}

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Aggregates multiple platform adapters behind one search call.
 *
 * - All selected adapters are queried in parallel.
 * - Each adapter is isolated by a timeout and by error handling, so one
 *   slow/failing/unauthorized platform never fails the whole search.
 * - Results are grouped by normalized title + artists, keeping every
 *   platform source; the best-ranked source represents the group.
 * - Relevance = title/artist match quality + platform weight.
 * - Pagination is applied to the globally merged and deduplicated pool.
 */
export class DefaultSearchEngine implements SearchEngine {
  private readonly adapters = new Map<PlatformId, PlatformAdapter>();
  private readonly timeoutMs: number;
  private readonly platformWeights: Partial<Record<PlatformId, number>>;
  private readonly defaultLimit: number;
  private readonly now: () => Date;

  constructor(config: SearchEngineConfig = {}) {
    this.timeoutMs = Math.max(1, config.timeoutMs ?? DEFAULT_TIMEOUT_MS);
    this.platformWeights = config.platformWeights ?? {};
    this.defaultLimit = clamp(config.defaultLimit ?? DEFAULT_LIMIT, 1, MAX_LIMIT);
    this.now = config.now ?? (() => new Date());
  }

  registerAdapter(adapter: PlatformAdapter): void {
    this.adapters.set(adapter.id, adapter);
  }

  listAdapters(): readonly PlatformAdapter[] {
    return [...this.adapters.values()];
  }

  async search(keyword: string, options: SearchOptions = {}): Promise<SearchEngineResult> {
    const trimmedKeyword = keyword.trim();
    const offset = Math.max(0, Math.floor(options.offset ?? 0));
    const limit = clamp(Math.floor(options.limit ?? this.defaultLimit), 1, MAX_LIMIT);
    const selected = this.selectAdapters(options.platforms);
    const executedAt = this.now().toISOString();

    if (trimmedKeyword.length === 0) {
      return {
        keyword: trimmedKeyword,
        items: [],
        groups: [],
        platformStatuses: selected.map((adapter) => ({
          platform: adapter.id,
          status: 'error' as const,
          count: 0,
          errorMessage: EMPTY_KEYWORD_MESSAGE,
        })),
        executedAt,
        offset,
        limit,
        total: 0,
        hasMore: false,
      };
    }

    // Fetch enough per platform so the globally merged page can be filled.
    const perPlatformLimit = clamp(offset + limit, 1, MAX_LIMIT);
    const adapterOptions: SearchOptions = {
      limit: perPlatformLimit,
      offset: 0,
      ...(options.market !== undefined ? { market: options.market } : {}),
    };

    const results = await Promise.all(
      selected.map((adapter) => this.searchAdapter(adapter, trimmedKeyword, adapterOptions)),
    );

    const platformStatuses = results.map((result) => ({
      platform: result.platform,
      status: result.status,
      count: result.items.length,
      ...(result.errorMessage !== undefined ? { errorMessage: result.errorMessage } : {}),
    }));

    const groups = this.buildGroups(results, trimmedKeyword);
    const total = groups.length;
    const page = groups.slice(offset, offset + limit);

    return {
      keyword: trimmedKeyword,
      items: page.map((group) => group.track),
      groups: page,
      platformStatuses,
      executedAt,
      offset,
      limit,
      total,
      hasMore: offset + limit < total,
    };
  }

  private selectAdapters(platforms?: readonly string[]): PlatformAdapter[] {
    const all = [...this.adapters.values()];
    if (!platforms || platforms.length === 0) return all;
    const allowed = new Set(platforms);
    return all.filter((adapter) => allowed.has(adapter.id));
  }

  private async searchAdapter(
    adapter: PlatformAdapter,
    keyword: string,
    options: SearchOptions,
  ): Promise<PlatformSearchResult<UnifiedTrack>> {
    let capabilities: PlatformCapabilities;
    try {
      capabilities = adapter.getCapabilities();
    } catch (error) {
      return {
        platform: adapter.id,
        status: 'error',
        items: [],
        errorMessage: describeError(error),
      };
    }
    if (capabilities.searchTracks !== true) {
      return {
        platform: adapter.id,
        status: 'unsupported',
        items: [],
        errorMessage: `${adapter.name} adapter search is not enabled.`,
      };
    }

    return new Promise((resolve) => {
      let settled = false;
      const timerHandle: { timer?: ReturnType<typeof setTimeout> } = {};
      const finish = (result: PlatformSearchResult<UnifiedTrack>): void => {
        if (settled) return;
        settled = true;
        if (timerHandle.timer !== undefined) clearTimeout(timerHandle.timer);
        resolve(result);
      };

      timerHandle.timer = setTimeout(() => {
        finish({
          platform: adapter.id,
          status: 'timeout',
          items: [],
          errorMessage: `Search timed out after ${this.timeoutMs}ms.`,
        });
      }, this.timeoutMs);

      Promise.resolve()
        .then(() => adapter.searchTracks(keyword, options))
        .then((result) => {
          if (!result || typeof result !== 'object') {
            throw new Error('Adapter returned an invalid search result.');
          }
          finish({
            platform: adapter.id,
            status: result.status,
            items: Array.isArray(result.items) ? result.items : [],
            ...(result.total !== undefined ? { total: result.total } : {}),
            ...(result.errorMessage !== undefined ? { errorMessage: result.errorMessage } : {}),
          });
        })
        .catch((error: unknown) => {
          finish({
            platform: adapter.id,
            status: 'error',
            items: [],
            errorMessage: describeError(error),
          });
        });
    });
  }

  private platformWeight(platform: PlatformId): number {
    const configured = this.platformWeights[platform];
    return typeof configured === 'number' && Number.isFinite(configured)
      ? configured
      : defaultPlatformWeight(platform);
  }

  private buildGroups(
    results: readonly PlatformSearchResult<UnifiedTrack>[],
    keyword: string,
  ): AggregatedSearchGroup[] {
    const sourced: SourcedTrack[] = [];
    let order = 0;
    for (const result of results) {
      for (const track of result.items) {
        const weight = this.platformWeight(track.platform);
        sourced.push({
          track,
          weight,
          score: scoreRelevance(track, keyword, weight),
          order: order++,
        });
      }
    }
    sourced.sort((a, b) => this.compareSourced(a, b));

    const groups = new Map<string, AggregatedSearchGroup>();
    const seenSources = new Map<string, Set<string>>();
    for (const source of sourced) {
      const key = trackGroupKey(source.track.title, source.track.artists);
      const identity = `${source.track.platform}\u0000${source.track.platformTrackId}`;
      const seen = seenSources.get(key) ?? new Set<string>();
      if (seen.has(identity)) continue;
      seen.add(identity);
      seenSources.set(key, seen);

      let group = groups.get(key);
      if (!group) {
        group = {
          track: source.track,
          sources: [],
          platforms: [],
          score: source.score,
        };
        groups.set(key, group);
      }
      group.sources.push(source.track);
      if (!group.platforms.includes(source.track.platform)) {
        group.platforms.push(source.track.platform);
      }
    }

    return [...groups.values()].sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score;
      const weightA = this.platformWeight(a.track.platform);
      const weightB = this.platformWeight(b.track.platform);
      if (weightA !== weightB) return weightB - weightA;
      return compareStrings(a.track.title, b.track.title) || compareStrings(a.track.id, b.track.id);
    });
  }

  private compareSourced(a: SourcedTrack, b: SourcedTrack): number {
    if (a.score !== b.score) return b.score - a.score;
    if (a.weight !== b.weight) return b.weight - a.weight;
    return (
      compareStrings(a.track.title, b.track.title) ||
      compareStrings(a.track.id, b.track.id) ||
      a.order - b.order
    );
  }
}

export function createSearchEngine(config: SearchEngineConfig = {}): SearchEngine {
  return new DefaultSearchEngine(config);
}
