/** Pure helpers for AppSettings preference fields edited by the settings page. */

export function normalizeSearchPlatforms(platforms: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of platforms) {
    const platform = raw.trim();
    if (!platform || seen.has(platform)) continue;
    seen.add(platform);
    result.push(platform);
  }
  return result;
}

export function togglePlatformPreference(current: readonly string[], platformId: string): string[] {
  const id = platformId.trim();
  const normalized = normalizeSearchPlatforms(current);
  if (!id) return normalized;
  return normalized.includes(id) ? normalized.filter((item) => item !== id) : [...normalized, id];
}
