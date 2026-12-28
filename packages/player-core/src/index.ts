import type { PlayerService, PlayerState, PlayResult, UnifiedTrack } from '@linnmusic/shared';

export type { PlayerService, PlayerState, PlayResult };

export interface PlaybackAdapter {
  canPlay(track: UnifiedTrack): boolean;
  play(track: UnifiedTrack): Promise<PlayResult>;
}

export const PLAYER_CORE_MODULE_INFO = {
  packageName: '@linnmusic/player-core',
  owner: 'DeepSeek Harness (joint review with Antigravity)',
  targetMilestone: 'M1 / M3',
} as const;
