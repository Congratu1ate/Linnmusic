import { contextBridge, ipcRenderer } from 'electron';
import type { LinnmusicBridgeApi } from '@linnmusic/shared';
import { IPC_CHANNELS } from '@linnmusic/shared/ipc-channels';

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
  },
  library: {
    getOverview: () => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_GET_OVERVIEW),
  },
};

contextBridge.exposeInMainWorld('linnmusic', bridgeApi);
