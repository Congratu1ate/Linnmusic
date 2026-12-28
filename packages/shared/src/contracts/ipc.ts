import { z } from 'zod';
import { IPC_CHANNELS } from './ipc-channels';
import type { IpcResult } from '../errors/app-error';
import type { LibraryOverview } from './library';
import type { AggregatedSearchResponse, PlatformStatusSummary, SearchOptions } from './platform';
import { SearchOptionsSchema } from './platform';
import type { PlayerState, PlayResult } from './player';
import type { AppSettings, AppSettingsPatch, ThemeMode } from './settings';
import { AppSettingsPatchSchema, ThemeModeSchema } from './settings';
import type { UnifiedTrack } from './track';
import { UnifiedTrackSchema } from './track';

export { ALLOWED_IPC_CHANNELS, IPC_CHANNELS, type IpcChannel } from './ipc-channels';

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

export const SearchQueryRequestSchema = z.object({
  keyword: z.string().trim().min(1).max(200),
  options: SearchOptionsSchema.optional(),
});

export type SearchQueryRequest = z.infer<typeof SearchQueryRequestSchema>;

export const PlayTrackRequestSchema = z.object({
  track: UnifiedTrackSchema,
});

export type PlayTrackRequest = z.infer<typeof PlayTrackRequestSchema>;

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
  };
  readonly library: {
    getOverview(): Promise<IpcResult<LibraryOverview>>;
  };
}
