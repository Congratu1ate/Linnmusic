import { z } from 'zod';
import type { PlatformId } from '../constants/platforms';
import type { PlaybackAvailability, UnifiedTrack } from './track';

export const PlatformCapabilitiesSchema = z.object({
  searchTracks: z.boolean(),
  searchArtists: z.boolean(),
  searchAlbums: z.boolean(),
  searchPlaylists: z.boolean(),
  metadata: z.boolean(),
  playback: z.boolean(),
  oauth: z.boolean(),
});

export type PlatformCapabilities = z.infer<typeof PlatformCapabilitiesSchema>;

export const PlatformVerificationStatusSchema = z.enum([
  'unverified',
  'official_approved',
  'external_only',
  'restricted',
]);

export type PlatformVerificationStatus = z.infer<typeof PlatformVerificationStatusSchema>;

export const PlatformStatusSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  regionScope: z.enum(['global', 'cn']),
  priority: z.enum(['P1', 'P1/P2', 'P2']),
  verificationStatus: PlatformVerificationStatusSchema,
  capabilities: PlatformCapabilitiesSchema,
  notes: z.string(),
});

export type PlatformStatusSummary = z.infer<typeof PlatformStatusSummarySchema>;

export const SearchOptionsSchema = z.object({
  limit: z.number().int().min(1).max(50).optional(),
  offset: z.number().int().min(0).optional(),
  platforms: z.array(z.string().min(1)).optional(),
  market: z.string().min(2).max(5).optional(),
});

export type SearchOptions = z.infer<typeof SearchOptionsSchema>;

export interface PlatformSearchResult<T = UnifiedTrack> {
  platform: PlatformId;
  status: 'ok' | 'unsupported' | 'timeout' | 'unauthorized' | 'error';
  items: T[];
  total?: number;
  errorMessage?: string;
}

export interface AggregatedSearchResponse {
  keyword: string;
  items: UnifiedTrack[];
  platformStatuses: Array<{
    platform: PlatformId;
    status: PlatformSearchResult['status'];
    count: number;
    errorMessage?: string;
  }>;
  executedAt: string;
}

export interface PlatformAdapter {
  readonly id: PlatformId;
  readonly name: string;
  getCapabilities(): PlatformCapabilities;
  searchTracks(
    keyword: string,
    options?: SearchOptions,
  ): Promise<PlatformSearchResult<UnifiedTrack>>;
  getTrackDetail?(platformTrackId: string): Promise<UnifiedTrack | null>;
  getPlaybackAvailability?(track: UnifiedTrack): Promise<PlaybackAvailability>;
  getOfficialUrl?(track: UnifiedTrack): Promise<string | null>;
}

export function createUnverifiedCapabilities(): PlatformCapabilities {
  return {
    searchTracks: false,
    searchArtists: false,
    searchAlbums: false,
    searchPlaylists: false,
    metadata: false,
    playback: false,
    oauth: false,
  };
}
