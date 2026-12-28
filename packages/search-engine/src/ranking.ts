import { PLATFORM_DESCRIPTORS, type PlatformId, type UnifiedTrack } from '@linnmusic/shared';
import { normalizeText } from './normalize';

/** Weight fallback for adapters not present in PLATFORM_DESCRIPTORS. */
export const DEFAULT_PLATFORM_WEIGHT = 0.5;

const PRIORITY_WEIGHTS: Readonly<Record<string, number>> = {
  P1: 1,
  'P1/P2': 0.9,
  P2: 0.8,
};

const TITLE_WEIGHT = 0.7;
const ARTIST_WEIGHT = 0.3;
const MATCH_SCALE = 100;
const PLATFORM_WEIGHT_SCALE = 10;

/** Default platform weight derived from the descriptor priority (P1 > P1/P2 > P2). */
export function defaultPlatformWeight(platform: PlatformId): number {
  const descriptor = PLATFORM_DESCRIPTORS.find((candidate) => candidate.id === platform);
  if (!descriptor) return DEFAULT_PLATFORM_WEIGHT;
  return PRIORITY_WEIGHTS[descriptor.priority] ?? DEFAULT_PLATFORM_WEIGHT;
}

/**
 * Score a single text field against a keyword:
 * exact (1) > prefix (0.9) > substring (0.75) > token overlap (max 0.5).
 */
export function fieldMatchScore(value: string, keyword: string): number {
  const haystack = normalizeText(value);
  const needle = normalizeText(keyword);
  if (!haystack || !needle) return 0;
  if (haystack === needle) return 1;
  if (haystack.startsWith(needle)) return 0.9;
  if (haystack.includes(needle)) return 0.75;
  const haystackTokens = haystack.split(' ').filter((token) => token.length > 0);
  const queryTokens = needle.split(' ').filter((token) => token.length > 0);
  if (queryTokens.length === 0) return 0;
  let matched = 0;
  for (const token of queryTokens) {
    if (haystackTokens.some((candidate) => candidate === token || candidate.startsWith(token))) {
      matched += 1;
    }
  }
  if (matched === 0) return 0;
  return 0.5 * (matched / queryTokens.length);
}

/** Title/artist match quality in [0, 1]; the best matching artist counts. */
export function scoreTrackMatch(
  track: Pick<UnifiedTrack, 'title' | 'artists'>,
  keyword: string,
): number {
  const titleScore = fieldMatchScore(track.title, keyword);
  let artistScore = 0;
  for (const artist of track.artists) {
    artistScore = Math.max(artistScore, fieldMatchScore(artist, keyword));
  }
  return titleScore * TITLE_WEIGHT + artistScore * ARTIST_WEIGHT;
}

/**
 * Combined relevance score: match quality dominates, platform weight
 * (0..1) breaks ties between equally relevant results.
 */
export function scoreRelevance(
  track: Pick<UnifiedTrack, 'title' | 'artists' | 'platform'>,
  keyword: string,
  platformWeight: number,
): number {
  const score =
    scoreTrackMatch(track, keyword) * MATCH_SCALE + platformWeight * PLATFORM_WEIGHT_SCALE;
  return Math.round(score * 1_000_000) / 1_000_000;
}
