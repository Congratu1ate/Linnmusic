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
  LIBRARY_PICK_AND_SCAN_FOLDERS: 'library:pickAndScanFolders',
  LIBRARY_LIST_LOCAL_TRACKS: 'library:listLocalTracks',
  LIBRARY_LIST_FAVORITES: 'library:listFavorites',
  LIBRARY_TOGGLE_FAVORITE: 'library:toggleFavorite',
  LIBRARY_LIST_PLAYLISTS: 'library:listPlaylists',
  LIBRARY_CREATE_PLAYLIST: 'library:createPlaylist',
  LIBRARY_RENAME_PLAYLIST: 'library:renamePlaylist',
  LIBRARY_DELETE_PLAYLIST: 'library:deletePlaylist',
  LIBRARY_LIST_PLAYLIST_TRACKS: 'library:listPlaylistTracks',
  LIBRARY_ADD_TO_PLAYLIST: 'library:addToPlaylist',
  LIBRARY_REMOVE_FROM_PLAYLIST: 'library:removeFromPlaylist',
  LIBRARY_REORDER_PLAYLIST: 'library:reorderPlaylist',
  LIBRARY_LIST_HISTORY: 'library:listHistory',
  LIBRARY_RECORD_PLAY: 'library:recordPlay',
  LIBRARY_LIST_SEARCH_HISTORY: 'library:listSearchHistory',
  LIBRARY_RECORD_SEARCH: 'library:recordSearch',
  LIBRARY_CLEAR_SEARCH_HISTORY: 'library:clearSearchHistory',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

export const ALLOWED_IPC_CHANNELS: ReadonlySet<string> = new Set(Object.values(IPC_CHANNELS));

/** Main -> renderer events. Kept separate from the invoke-request whitelist. */
export const IPC_EVENTS = {
  PLAYER_GLOBAL_SHORTCUT: 'player:globalShortcut',
} as const;

export type IpcEventChannel = (typeof IPC_EVENTS)[keyof typeof IPC_EVENTS];
