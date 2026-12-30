export {
  DefaultSearchEngine,
  createSearchEngine,
  type AggregatedSearchGroup,
  type SearchEngine,
  type SearchEngineConfig,
  type SearchEngineResult,
} from './search-engine';
export { normalizeArtistNames, normalizeText, trackGroupKey } from './normalize';
export {
  DEFAULT_PLATFORM_WEIGHT,
  defaultPlatformWeight,
  fieldMatchScore,
  scoreRelevance,
  scoreTrackMatch,
} from './ranking';

export const SEARCH_ENGINE_MODULE_INFO = {
  packageName: '@linnmusic/search-engine',
  owner: 'DeepSeek Harness',
  targetMilestone: 'M2',
} as const;
