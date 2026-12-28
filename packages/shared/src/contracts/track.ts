import { z } from 'zod';
import type { PlatformId } from '../constants/platforms';

export const PlaybackAvailabilitySchema = z.enum([
  'playable',
  'external_only',
  'unavailable',
  'unknown',
]);

export type PlaybackAvailability = z.infer<typeof PlaybackAvailabilitySchema>;

export const UnifiedTrackSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  artists: z.array(z.string().min(1)).min(1),
  album: z.string().optional(),
  coverUrl: z.string().optional(),
  durationMs: z.number().int().nonnegative().optional(),
  platform: z.string().min(1),
  platformTrackId: z.string().min(1),
  platformUrl: z.string().optional(),
  availability: PlaybackAvailabilitySchema,
  version: z.string().optional(),
  isrc: z.string().optional(),
});

export interface UnifiedTrack {
  id: string;
  title: string;
  artists: string[];
  album?: string;
  coverUrl?: string;
  durationMs?: number;
  platform: PlatformId;
  platformTrackId: string;
  platformUrl?: string;
  availability: PlaybackAvailability;
  version?: string;
  isrc?: string;
}

export const UnifiedArtistSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  avatarUrl: z.string().optional(),
  platform: z.string().min(1),
  platformArtistId: z.string().min(1),
  platformUrl: z.string().optional(),
});

export type UnifiedArtist = z.infer<typeof UnifiedArtistSchema>;

export const UnifiedAlbumSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  artists: z.array(z.string().min(1)),
  coverUrl: z.string().optional(),
  releaseDate: z.string().optional(),
  trackCount: z.number().int().nonnegative().optional(),
  platform: z.string().min(1),
  platformAlbumId: z.string().min(1),
  platformUrl: z.string().optional(),
});

export type UnifiedAlbum = z.infer<typeof UnifiedAlbumSchema>;

export const UnifiedPlaylistSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  creator: z.string().optional(),
  coverUrl: z.string().optional(),
  trackCount: z.number().int().nonnegative().optional(),
  platform: z.string().min(1),
  platformPlaylistId: z.string().min(1),
  platformUrl: z.string().optional(),
});

export type UnifiedPlaylist = z.infer<typeof UnifiedPlaylistSchema>;
