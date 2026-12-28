export const KNOWN_PLATFORM_IDS = [
  'spotify',
  'apple-music',
  'qq-music',
  'netease',
  'kugou',
  'deezer',
  'youtube-music',
] as const;

export type KnownPlatformId = (typeof KNOWN_PLATFORM_IDS)[number];

/**
 * Extensible platform identifier (supports future plugin/adapter IDs).
 */
export type PlatformId = KnownPlatformId | (string & {});

export interface PlatformDescriptor {
  id: KnownPlatformId;
  displayName: string;
  regionScope: 'global' | 'cn';
  priority: 'P1' | 'P1/P2' | 'P2';
  officialDocsHint: string;
}

export const PLATFORM_DESCRIPTORS: readonly PlatformDescriptor[] = [
  {
    id: 'spotify',
    displayName: 'Spotify',
    regionScope: 'global',
    priority: 'P1',
    officialDocsHint: 'Spotify Web API & OAuth 2.0 PKCE',
  },
  {
    id: 'apple-music',
    displayName: 'Apple Music',
    regionScope: 'global',
    priority: 'P1',
    officialDocsHint: 'Apple Music API & MusicKit',
  },
  {
    id: 'qq-music',
    displayName: 'QQ 音乐',
    regionScope: 'cn',
    priority: 'P1/P2',
    officialDocsHint: '官方开放能力或授权合作（待核实）',
  },
  {
    id: 'netease',
    displayName: '网易云音乐',
    regionScope: 'cn',
    priority: 'P1/P2',
    officialDocsHint: '官方开放能力或授权合作（待核实）',
  },
  {
    id: 'kugou',
    displayName: '酷狗音乐',
    regionScope: 'cn',
    priority: 'P2',
    officialDocsHint: '官方开放能力或授权合作（待核实）',
  },
  {
    id: 'deezer',
    displayName: 'Deezer',
    regionScope: 'global',
    priority: 'P2',
    officialDocsHint: 'Deezer Developers API（待核实）',
  },
  {
    id: 'youtube-music',
    displayName: 'YouTube Music',
    regionScope: 'global',
    priority: 'P2',
    officialDocsHint: 'YouTube Data API & 官方页面跳转（待核实）',
  },
] as const;
