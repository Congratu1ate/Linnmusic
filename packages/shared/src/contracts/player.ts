import { z } from 'zod';
import { UnifiedTrackSchema, type UnifiedTrack } from './track';
import { AppErrorCodeSchema } from '../errors/app-error';

export const RepeatModeSchema = z.enum(['off', 'all', 'one']);
export type RepeatMode = z.infer<typeof RepeatModeSchema>;

export const PlaybackEngineStatusSchema = z.enum(['idle', 'loading', 'playing', 'paused', 'error']);
export type PlaybackEngineStatus = z.infer<typeof PlaybackEngineStatusSchema>;

/** Default output volume used by both the player engine and persisted settings. */
export const DEFAULT_PLAYER_VOLUME = 0.8;

export const PlayResultStatusSchema = z.enum([
  'playing_embedded',
  'requires_external',
  'unavailable',
  'failed',
]);
export type PlayResultStatus = z.infer<typeof PlayResultStatusSchema>;

export const PlayResultSchema = z.object({
  status: PlayResultStatusSchema,
  externalUrl: z.string().optional(),
  reason: z.string().optional(),
  errorCode: AppErrorCodeSchema.optional(),
});
export type PlayResult = z.infer<typeof PlayResultSchema>;

export const PlayerStateSchema = z.object({
  status: PlaybackEngineStatusSchema,
  currentTrack: UnifiedTrackSchema.nullable(),
  positionMs: z.number().int().nonnegative(),
  durationMs: z.number().int().nonnegative(),
  volume: z.number().min(0).max(1),
  muted: z.boolean(),
  repeatMode: RepeatModeSchema,
  shuffle: z.boolean(),
  queueLength: z.number().int().nonnegative(),
});

export type PlayerState = z.infer<typeof PlayerStateSchema>;

export interface PlayerService {
  play(track: UnifiedTrack): Promise<PlayResult>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  setVolume(volume: number): Promise<void>;
  getState(): PlayerState;
}

export function createInitialPlayerState(): PlayerState {
  return {
    status: 'idle',
    currentTrack: null,
    positionMs: 0,
    durationMs: 0,
    volume: DEFAULT_PLAYER_VOLUME,
    muted: false,
    repeatMode: 'off',
    shuffle: false,
    queueLength: 0,
  };
}
