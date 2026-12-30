/**
 * Official website search deep links for platforms whose capability-matrix
 * conclusion is "deep link only" (网易云音乐 / 酷狗音乐).
 *
 * These are plain HTTPS links to the official sites: no scraping, no
 * unofficial APIs. The keyword is encoded exactly once with encodeURIComponent.
 */

export interface OfficialSearchLink {
  platformId: 'netease' | 'kugou';
  /** These entries always open the official site externally, never in-app. */
  availability: 'external_only';
  url: string;
}

export function buildNeteaseSearchUrl(keyword: string): string | null {
  const trimmed = keyword.trim();
  if (!trimmed) return null;
  return `https://music.163.com/#/search/m/?s=${encodeURIComponent(trimmed)}&type=1`;
}

export function buildKugouSearchUrl(keyword: string): string | null {
  const trimmed = keyword.trim();
  if (!trimmed) return null;
  return `https://www.kugou.com/yy/html/search.html#searchType=song&searchKeyWord=${encodeURIComponent(trimmed)}`;
}

export function buildOfficialSearchLinks(keyword: string): OfficialSearchLink[] {
  const links: OfficialSearchLink[] = [];
  const netease = buildNeteaseSearchUrl(keyword);
  if (netease) {
    links.push({ platformId: 'netease', availability: 'external_only', url: netease });
  }
  const kugou = buildKugouSearchUrl(keyword);
  if (kugou) {
    links.push({ platformId: 'kugou', availability: 'external_only', url: kugou });
  }
  return links;
}
