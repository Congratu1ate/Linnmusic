import { z } from 'zod';
import { UnifiedTrackSchema } from './track';

export const LocalTrackMetaSchema = z.object({
  id: z.string().min(1),
  filePath: z.string().min(1),
  title: z.string().min(1),
  artists: z.array(z.string().min(1)),
  album: z.string().optional(),
  durationMs: z.number().int().nonnegative().optional(),
  format: z.string().min(1),
  fileMissing: z.boolean().default(false),
  addedAt: z.string(),
});

export type LocalTrackMeta = z.infer<typeof LocalTrackMetaSchema>;

export const PlaylistSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  trackCount: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Playlist = z.infer<typeof PlaylistSchema>;

export const FavoriteEntrySchema = z.object({
  track: UnifiedTrackSchema,
  favoritedAt: z.string(),
});

export type FavoriteEntry = z.infer<typeof FavoriteEntrySchema>;

export const HistoryEntrySchema = z.object({
  id: z.string().min(1),
  track: UnifiedTrackSchema,
  playedAt: z.string(),
});

export type HistoryEntry = z.infer<typeof HistoryEntrySchema>;

export const LibraryOverviewSchema = z.object({
  favoritesCount: z.number().int().nonnegative(),
  playlistsCount: z.number().int().nonnegative(),
  localTracksCount: z.number().int().nonnegative(),
  historyCount: z.number().int().nonnegative(),
  databaseReady: z.boolean(),
});

export type LibraryOverview = z.infer<typeof LibraryOverviewSchema>;
