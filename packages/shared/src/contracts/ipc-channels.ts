export const IPC_CHANNELS = {
  SYSTEM_GET_INFO: 'system:getInfo',
  SYSTEM_OPEN_EXTERNAL: 'system:openExternal',
  SYSTEM_SET_TITLE_BAR_THEME: 'system:setTitleBarTheme',
  SETTINGS_GET: 'settings:get',
  SETTINGS_UPDATE: 'settings:update',
  PLATFORM_LIST_CAPABILITIES: 'platform:listCapabilities',
  SEARCH_QUERY: 'search:query',
  PLAYER_GET_STATE: 'player:getState',
  PLAYER_PLAY_TRACK: 'player:playTrack',
  LIBRARY_GET_OVERVIEW: 'library:getOverview',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

export const ALLOWED_IPC_CHANNELS: ReadonlySet<string> = new Set(Object.values(IPC_CHANNELS));
