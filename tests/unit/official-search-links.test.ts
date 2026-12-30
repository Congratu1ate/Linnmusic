import { describe, expect, it } from 'vitest';
import {
  buildKugouSearchUrl,
  buildNeteaseSearchUrl,
  buildOfficialSearchLinks,
} from '../../apps/desktop/src/renderer/src/services/official-search-links';

describe('official search deep links', () => {
  const keyword = '周杰伦 晴天&a/b?c=1';
  const encoded = encodeURIComponent(keyword);

  it('builds the NetEase official site search deep link with encoded keyword', () => {
    const url = buildNeteaseSearchUrl(keyword);
    expect(url).toBe(`https://music.163.com/#/search/m/?s=${encoded}&type=1`);
    expect(url).toContain(encoded);
  });

  it('builds the Kugou official site search deep link with encoded keyword', () => {
    const url = buildKugouSearchUrl(keyword);
    expect(url).toBe(
      `https://www.kugou.com/yy/html/search.html#searchType=song&searchKeyWord=${encoded}`,
    );
    expect(url).toContain(encoded);
  });

  it('trims keywords and returns nothing for empty input', () => {
    expect(buildNeteaseSearchUrl('  test  ')).toContain('s=test&type=1');
    expect(buildKugouSearchUrl('  test  ')).toContain('searchKeyWord=test');
    expect(buildNeteaseSearchUrl('   ')).toBeNull();
    expect(buildKugouSearchUrl('')).toBeNull();
    expect(buildOfficialSearchLinks('  ')).toEqual([]);
  });

  it('returns external_only deep links for NetEase and Kugou only', () => {
    const links = buildOfficialSearchLinks(keyword);
    expect(links.map((link) => link.platformId)).toEqual(['netease', 'kugou']);
    expect(links.every((link) => link.availability === 'external_only')).toBe(true);
    expect(links.map((link) => new URL(link.url).hostname)).toEqual([
      'music.163.com',
      'www.kugou.com',
    ]);
  });
});
