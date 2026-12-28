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
  // M1 scanner additions (all optional, backward compatible).
  albumArtist: z.string().optional(),
  genre: z.string().optional(),
  year: z.number().int().positive().optional(),
  trackNo: z.number().int().positive().optional(),
  discNo: z.number().int().positive().optional(),
  fileSizeBytes: z.number().int().nonnegative().optional(),
  modifiedAt: z.string().optional(),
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

// M1 persistence additions (backward compatible).
export const SearchHistoryEntrySchema = z.object({
  id: z.string().min(1),
  keyword: z.string().min(1),
  searchedAt: z.string(),
});

export type SearchHistoryEntry = z.infer<typeof SearchHistoryEntrySchema>;

/**
 * A stored track (favorite / playlist / history) plus, for local tracks
 * known to the main-process index, the file: playback URL minted by the
 * main process. The renderer never supplies paths to mint URLs from.
 */
export const TrackWithPlaybackSchema = z.object({
  track: UnifiedTrackSchema,
  playbackUrl: z.string().min(1).optional(),
});

export type TrackWithPlayback = z.infer<typeof TrackWithPlaybackSchema>;

export const FavoriteWithPlaybackSchema = FavoriteEntrySchema.extend({
  playbackUrl: z.string().min(1).optional(),
});

export type FavoriteWithPlayback = z.infer<typeof FavoriteWithPlaybackSchema>;

export const HistoryWithPlaybackSchema = HistoryEntrySchema.extend({
  playbackUrl: z.string().min(1).optional(),
});

export type HistoryWithPlayback = z.infer<typeof HistoryWithPlaybackSchema>;
