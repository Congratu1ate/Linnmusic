import { z } from 'zod';
import { IPC_CHANNELS } from './ipc-channels';
import type { IpcResult } from '../errors/app-error';
import {
  LocalTrackMetaSchema,
  type FavoriteWithPlayback,
  type HistoryWithPlayback,
  type LibraryOverview,
  type Playlist,
  type SearchHistoryEntry,
  type TrackWithPlayback,
} from './library';
import type { AggregatedSearchResponse, PlatformStatusSummary, SearchOptions } from './platform';
import { SearchOptionsSchema } from './platform';
import type { PlayerState, PlayResult } from './player';
import type { AppSettings, AppSettingsPatch, ThemeMode } from './settings';
import { AppSettingsPatchSchema, ThemeModeSchema } from './settings';
import type { UnifiedTrack } from './track';
import { UnifiedTrackSchema } from './track';

export {
  ALLOWED_IPC_CHANNELS,
  IPC_CHANNELS,
  IPC_EVENTS,
  type IpcChannel,
  type IpcEventChannel,
} from './ipc-channels';

export const SystemInfoSchema = z.object({
  appName: z.string(),
  appVersion: z.string(),
  platform: z.enum(['win32', 'darwin', 'linux', 'other']),
  arch: z.string(),
  electronVersion: z.string(),
  nodeVersion: z.string(),
  chromeVersion: z.string(),
  security: z.object({
    contextIsolation: z.boolean(),
    nodeIntegration: z.boolean(),
    sandbox: z.boolean(),
    safeStorageAvailable: z.boolean(),
  }),
});

export type SystemInfo = z.infer<typeof SystemInfoSchema>;

export const OpenExternalRequestSchema = z.object({
  url: z.string().min(1).max(2048),
});

export type OpenExternalRequest = z.infer<typeof OpenExternalRequestSchema>;

export const SetTitleBarThemeRequestSchema = z.object({
  theme: ThemeModeSchema,
});

export type SetTitleBarThemeRequest = z.infer<typeof SetTitleBarThemeRequestSchema>;

export const GlobalShortcutActionSchema = z.enum(['play-pause', 'previous', 'next']);
export type GlobalShortcutAction = z.infer<typeof GlobalShortcutActionSchema>;

export const GlobalShortcutEventPayloadSchema = z.object({
  action: GlobalShortcutActionSchema,
});
export type GlobalShortcutEventPayload = z.infer<typeof GlobalShortcutEventPayloadSchema>;

export const SearchQueryRequestSchema = z.object({
  keyword: z.string().trim().min(1).max(200),
  options: SearchOptionsSchema.optional(),
});

export type SearchQueryRequest = z.infer<typeof SearchQueryRequestSchema>;

export const PlayTrackRequestSchema = z.object({
  track: UnifiedTrackSchema,
});

export type PlayTrackRequest = z.infer<typeof PlayTrackRequestSchema>;

/**
 * A scanned local track plus the file: URL the main process minted for it.
 * URLs are only issued for files under folders the user picked in the
 * native dialog; the renderer never supplies filesystem paths to scan.
 */
export const ScannedLocalTrackSchema = LocalTrackMetaSchema.extend({
  playbackUrl: z.string().min(1),
});
export type ScannedLocalTrack = z.infer<typeof ScannedLocalTrackSchema>;

export const LocalScanResultSchema = z.object({
  canceled: z.boolean(),
  tracks: z.array(ScannedLocalTrackSchema),
  errorCount: z.number().int().nonnegative(),
});
export type LocalScanResult = z.infer<typeof LocalScanResultSchema>;

// M1 persistence requests. Track payloads are metadata only; playback URLs
// are minted by the main process from its own index, never from renderer
// supplied paths.
export const ToggleFavoriteRequestSchema = z.object({ track: UnifiedTrackSchema });
export const CreatePlaylistRequestSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional(),
});
export const RenamePlaylistRequestSchema = z.object({
  playlistId: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional(),
});
export const PlaylistIdRequestSchema = z.object({ playlistId: z.string().min(1) });
export const AddToPlaylistRequestSchema = z.object({
  playlistId: z.string().min(1),
  track: UnifiedTrackSchema,
});
export const RemoveFromPlaylistRequestSchema = z.object({
  playlistId: z.string().min(1),
  trackId: z.string().min(1),
});
export const ReorderPlaylistRequestSchema = z.object({
  playlistId: z.string().min(1),
  trackIds: z.array(z.string().min(1)).max(10000),
});
export const ListHistoryRequestSchema = z
  .object({ limit: z.number().int().min(1).max(1000).optional() })
  .optional();
export const RecordPlayRequestSchema = z.object({ track: UnifiedTrackSchema });
export const RecordSearchRequestSchema = z.object({
  keyword: z.string().trim().min(1).max(200),
});

export const IPC_REQUEST_SCHEMAS = {
  [IPC_CHANNELS.SYSTEM_GET_INFO]: z.undefined().optional(),
  [IPC_CHANNELS.SYSTEM_OPEN_EXTERNAL]: OpenExternalRequestSchema,
  [IPC_CHANNELS.SYSTEM_SET_TITLE_BAR_THEME]: SetTitleBarThemeRequestSchema,
  [IPC_CHANNELS.SETTINGS_GET]: z.undefined().optional(),
  [IPC_CHANNELS.SETTINGS_UPDATE]: AppSettingsPatchSchema,
  [IPC_CHANNELS.PLATFORM_LIST_CAPABILITIES]: z.undefined().optional(),
  [IPC_CHANNELS.SEARCH_QUERY]: SearchQueryRequestSchema,
  [IPC_CHANNELS.PLAYER_GET_STATE]: z.undefined().optional(),
  [IPC_CHANNELS.PLAYER_PLAY_TRACK]: PlayTrackRequestSchema,
  [IPC_CHANNELS.LIBRARY_GET_OVERVIEW]: z.undefined().optional(),
  [IPC_CHANNELS.LIBRARY_PICK_AND_SCAN_FOLDERS]: z.undefined().optional(),
  [IPC_CHANNELS.LIBRARY_LIST_LOCAL_TRACKS]: z.undefined().optional(),
  [IPC_CHANNELS.LIBRARY_LIST_FAVORITES]: z.undefined().optional(),
  [IPC_CHANNELS.LIBRARY_TOGGLE_FAVORITE]: ToggleFavoriteRequestSchema,
  [IPC_CHANNELS.LIBRARY_LIST_PLAYLISTS]: z.undefined().optional(),
  [IPC_CHANNELS.LIBRARY_CREATE_PLAYLIST]: CreatePlaylistRequestSchema,
  [IPC_CHANNELS.LIBRARY_RENAME_PLAYLIST]: RenamePlaylistRequestSchema,
  [IPC_CHANNELS.LIBRARY_DELETE_PLAYLIST]: PlaylistIdRequestSchema,
  [IPC_CHANNELS.LIBRARY_LIST_PLAYLIST_TRACKS]: PlaylistIdRequestSchema,
  [IPC_CHANNELS.LIBRARY_ADD_TO_PLAYLIST]: AddToPlaylistRequestSchema,
  [IPC_CHANNELS.LIBRARY_REMOVE_FROM_PLAYLIST]: RemoveFromPlaylistRequestSchema,
  [IPC_CHANNELS.LIBRARY_REORDER_PLAYLIST]: ReorderPlaylistRequestSchema,
  [IPC_CHANNELS.LIBRARY_LIST_HISTORY]: ListHistoryRequestSchema,
  [IPC_CHANNELS.LIBRARY_RECORD_PLAY]: RecordPlayRequestSchema,
  [IPC_CHANNELS.LIBRARY_LIST_SEARCH_HISTORY]: z.undefined().optional(),
  [IPC_CHANNELS.LIBRARY_RECORD_SEARCH]: RecordSearchRequestSchema,
  [IPC_CHANNELS.LIBRARY_CLEAR_SEARCH_HISTORY]: z.undefined().optional(),
} as const;

export interface LinnmusicBridgeApi {
  readonly system: {
    getInfo(): Promise<IpcResult<SystemInfo>>;
    openExternal(url: string): Promise<IpcResult<{ opened: boolean }>>;
    setTitleBarTheme(theme: ThemeMode): Promise<IpcResult<{ applied: boolean }>>;
  };
  readonly settings: {
    get(): Promise<IpcResult<AppSettings>>;
    update(patch: AppSettingsPatch): Promise<IpcResult<AppSettings>>;
  };
  readonly platform: {
    listCapabilities(): Promise<IpcResult<PlatformStatusSummary[]>>;
  };
  readonly search: {
    query(keyword: string, options?: SearchOptions): Promise<IpcResult<AggregatedSearchResponse>>;
  };
  readonly player: {
    getState(): Promise<IpcResult<PlayerState>>;
    playTrack(track: UnifiedTrack): Promise<IpcResult<PlayResult>>;
    /** Main-process global shortcuts; returns an unsubscribe function. */
    onGlobalShortcut(callback: (action: GlobalShortcutAction) => void): () => void;
  };
  readonly library: {
    getOverview(): Promise<IpcResult<LibraryOverview>>;
    pickAndScanFolders(): Promise<IpcResult<LocalScanResult>>;
    listLocalTracks(): Promise<IpcResult<ScannedLocalTrack[]>>;
    listFavorites(): Promise<IpcResult<FavoriteWithPlayback[]>>;
    toggleFavorite(track: UnifiedTrack): Promise<IpcResult<{ favorited: boolean }>>;
    listPlaylists(): Promise<IpcResult<Playlist[]>>;
    createPlaylist(name: string, description?: string): Promise<IpcResult<Playlist>>;
    renamePlaylist(
      playlistId: string,
      name: string,
      description?: string,
    ): Promise<IpcResult<Playlist>>;
    deletePlaylist(playlistId: string): Promise<IpcResult<{ deleted: boolean }>>;
    listPlaylistTracks(playlistId: string): Promise<IpcResult<TrackWithPlayback[]>>;
    addToPlaylist(playlistId: string, track: UnifiedTrack): Promise<IpcResult<{ added: boolean }>>;
    removeFromPlaylist(
      playlistId: string,
      trackId: string,
    ): Promise<IpcResult<{ removed: boolean }>>;
    reorderPlaylist(
      playlistId: string,
      trackIds: string[],
    ): Promise<IpcResult<{ reordered: boolean }>>;
    listHistory(limit?: number): Promise<IpcResult<HistoryWithPlayback[]>>;
    recordPlay(track: UnifiedTrack): Promise<IpcResult<{ recorded: boolean }>>;
    listSearchHistory(): Promise<IpcResult<SearchHistoryEntry[]>>;
    recordSearch(keyword: string): Promise<IpcResult<SearchHistoryEntry>>;
    clearSearchHistory(): Promise<IpcResult<{ cleared: boolean }>>;
  };
}
