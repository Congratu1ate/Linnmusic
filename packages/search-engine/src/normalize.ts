/** Text normalization shared by dedup grouping and relevance scoring. */

const COMBINING_MARKS = /[\u0300-\u036f]/g;
const PUNCTUATION_OR_SYMBOL = /[\p{P}\p{S}]+/gu;
const WHITESPACE = /\s+/g;
const ARTIST_SEPARATORS = /\s*(?:,|、|;|\/|&|\bfeat\.?\s+|\bft\.?\s+|\bfeaturing\s+)\s*/i;

/**
 * Normalize free text: Unicode NFKC/NFKD, strip diacritics, lower-case,
 * turn punctuation/symbols into spaces and collapse whitespace.
 * Falls back to a trimmed lower-case string when nothing survives.
 */
export function normalizeText(value: string): string {
  const normalized = value
    .normalize('NFKC')
    .normalize('NFKD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(PUNCTUATION_OR_SYMBOL, ' ')
    .replace(WHITESPACE, ' ')
    .trim();
  return normalized.length > 0 ? normalized : value.trim().toLowerCase();
}

function splitArtistValue(value: string): string[] {
  return value
    .split(ARTIST_SEPARATORS)
    .map((part) => normalizeText(part))
    .filter((part) => part.length > 0);
}

/** Normalize, split multi-artist strings, deduplicate and sort artist tokens. */
export function normalizeArtistNames(artists: readonly string[]): string[] {
  const names = artists.flatMap((artist) => splitArtistValue(artist));
  return [...new Set(names)].sort();
}

/**
 * Stable grouping key: normalized title + normalized artist set.
 * Same key means the same song for dedup purposes (artist order/case/
 * punctuation/full-width differences collapse to the same key).
 */
export function trackGroupKey(title: string, artists: readonly string[]): string {
  return `${normalizeText(title)}::${normalizeArtistNames(artists).join('|')}`;
}
