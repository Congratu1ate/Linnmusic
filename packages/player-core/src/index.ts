import type { PlayerService, PlayerState, PlayResult, UnifiedTrack } from '@linnmusic/shared';

export type { PlayerService, PlayerState, PlayResult };
export {
  PlayerEngine,
  type PlayerEngineEvent,
  type PlayerEngineListener,
  type PlayerEngineOptions,
} from './player-engine';

export interface PlaybackAdapter {
  canPlay(track: UnifiedTrack): boolean;
  play(track: UnifiedTrack): Promise<PlayResult>;
}

export const PLAYER_CORE_MODULE_INFO = {
  packageName: '@linnmusic/player-core',
  owner: 'Linnmusic core team',
  targetMilestone: 'M1 / M3',
} as const;
