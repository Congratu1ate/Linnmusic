import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import { GlobalShortcutEventPayloadSchema, type LinnmusicBridgeApi } from '@linnmusic/shared';
import { IPC_CHANNELS, IPC_EVENTS } from '@linnmusic/shared/ipc-channels';

const bridgeApi: LinnmusicBridgeApi = {
  system: {
    getInfo: () => ipcRenderer.invoke(IPC_CHANNELS.SYSTEM_GET_INFO),
    openExternal: (url) => ipcRenderer.invoke(IPC_CHANNELS.SYSTEM_OPEN_EXTERNAL, { url }),
    setTitleBarTheme: (theme) =>
      ipcRenderer.invoke(IPC_CHANNELS.SYSTEM_SET_TITLE_BAR_THEME, { theme }),
  },
  settings: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET),
    update: (patch) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_UPDATE, patch),
  },
  platform: {
    listCapabilities: () => ipcRenderer.invoke(IPC_CHANNELS.PLATFORM_LIST_CAPABILITIES),
  },
  search: {
    query: (keyword, options) =>
      ipcRenderer.invoke(IPC_CHANNELS.SEARCH_QUERY, { keyword, options }),
  },
  player: {
    getState: () => ipcRenderer.invoke(IPC_CHANNELS.PLAYER_GET_STATE),
    playTrack: (track) => ipcRenderer.invoke(IPC_CHANNELS.PLAYER_PLAY_TRACK, { track }),
    onGlobalShortcut: (callback) => {
      const listener = (_event: IpcRendererEvent, payload: unknown): void => {
        const parsed = GlobalShortcutEventPayloadSchema.safeParse(payload);
        if (!parsed.success) return;
        callback(parsed.data.action);
      };
      ipcRenderer.on(IPC_EVENTS.PLAYER_GLOBAL_SHORTCUT, listener);
      return () => {
        ipcRenderer.removeListener(IPC_EVENTS.PLAYER_GLOBAL_SHORTCUT, listener);
      };
    },
  },
  library: {
    getOverview: () => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_GET_OVERVIEW),
    pickAndScanFolders: () => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_PICK_AND_SCAN_FOLDERS),
    listLocalTracks: () => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_LIST_LOCAL_TRACKS),
    listFavorites: () => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_LIST_FAVORITES),
    toggleFavorite: (track) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_TOGGLE_FAVORITE, { track }),
    listPlaylists: () => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_LIST_PLAYLISTS),
    createPlaylist: (name, description) =>
      ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_CREATE_PLAYLIST, { name, description }),
    renamePlaylist: (playlistId, name, description) =>
      ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_RENAME_PLAYLIST, { playlistId, name, description }),
    deletePlaylist: (playlistId) =>
      ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_DELETE_PLAYLIST, { playlistId }),
    listPlaylistTracks: (playlistId) =>
      ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_LIST_PLAYLIST_TRACKS, { playlistId }),
    addToPlaylist: (playlistId, track) =>
      ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_ADD_TO_PLAYLIST, { playlistId, track }),
    removeFromPlaylist: (playlistId, trackId) =>
      ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_REMOVE_FROM_PLAYLIST, { playlistId, trackId }),
    reorderPlaylist: (playlistId, trackIds) =>
      ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_REORDER_PLAYLIST, { playlistId, trackIds }),
    listHistory: (limit) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_LIST_HISTORY, { limit }),
    recordPlay: (track) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_RECORD_PLAY, { track }),
    listSearchHistory: () => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_LIST_SEARCH_HISTORY),
    recordSearch: (keyword) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_RECORD_SEARCH, { keyword }),
    clearSearchHistory: () => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_CLEAR_SEARCH_HISTORY),
  },
};

contextBridge.exposeInMainWorld('linnmusic', bridgeApi);
