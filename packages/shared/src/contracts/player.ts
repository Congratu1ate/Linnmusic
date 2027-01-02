import { z } from 'zod';
import { UnifiedTrackSchema, type UnifiedTrack } from './track';
import { AppErrorCodeSchema } from '../errors/app-error';

export const RepeatModeSchema = z.enum(['off', 'all', 'one']);
export type RepeatMode = z.infer<typeof RepeatModeSchema>;

/** Default playback speed for the player engine and persisted settings. */
export const DEFAULT_PLAYBACK_RATE = 1;
export const MIN_PLAYBACK_RATE = 0.5;
export const MAX_PLAYBACK_RATE = 2;
export const PLAYBACK_RATE_STEP = 0.05;
export const PLAYBACK_RATE_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

/**
 * Normalizes playback speed:
 * - missing, non-numeric, non-finite or out-of-range (below 0.5 / above 2.0)
 *   values fall back to the default 1;
 * - valid values in [0.5, 2.0] snap to the nearest 0.05 step.
 */
export function normalizePlaybackRate(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_PLAYBACK_RATE;
  if (value < MIN_PLAYBACK_RATE || value > MAX_PLAYBACK_RATE) return DEFAULT_PLAYBACK_RATE;
  const rounded = Math.round(value / PLAYBACK_RATE_STEP) * PLAYBACK_RATE_STEP;
  return Number(Math.min(MAX_PLAYBACK_RATE, Math.max(MIN_PLAYBACK_RATE, rounded)).toFixed(2));
}

/** Next UI preset speed after the current normalized rate (2x wraps to 0.5x). */
export function nextPlaybackRatePreset(current: unknown): number {
  const rate = normalizePlaybackRate(current);
  const next = PLAYBACK_RATE_PRESETS.find((preset) => preset > rate + 1e-9);
  return next ?? PLAYBACK_RATE_PRESETS[0];
}

export const PlaybackRateSchema = z
  .number()
  .min(MIN_PLAYBACK_RATE)
  .max(MAX_PLAYBACK_RATE)
  .transform((value) => normalizePlaybackRate(value));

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
  playbackRate: PlaybackRateSchema,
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
    playbackRate: DEFAULT_PLAYBACK_RATE,
    repeatMode: 'off',
    shuffle: false,
    queueLength: 0,
  };
}
