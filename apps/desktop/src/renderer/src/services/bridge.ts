import {
  errResult,
  type AggregatedSearchResponse,
  type AppSettings,
  type AppSettingsPatch,
  type GlobalShortcutAction,
  type IpcResult,
  type FavoriteWithPlayback,
  type HistoryWithPlayback,
  type LibraryOverview,
  type LocalScanResult,
  type Playlist,
  type ScannedLocalTrack,
  type SearchHistoryEntry,
  type TrackWithPlayback,
  type LinnmusicBridgeApi,
  type PlatformStatusSummary,
  type PlayerState,
  type PlayResult,
  type SearchOptions,
  type SystemInfo,
  type ThemeMode,
  type UnifiedTrack,
} from '@linnmusic/shared';

function getBridge(): LinnmusicBridgeApi | null {
  return typeof window !== 'undefined' && window.linnmusic ? window.linnmusic : null;
}

function unavailableResult(): IpcResult<never> {
  return errResult(
    'INTERNAL_ERROR',
    'Desktop IPC bridge is unavailable in the current browser context.',
  );
}

export const desktopBridge = {
  isAvailable(): boolean {
    return getBridge() !== null;
  },

  async getSystemInfo(): Promise<IpcResult<SystemInfo>> {
    const bridge = getBridge();
    return bridge ? bridge.system.getInfo() : unavailableResult();
  },

  async openExternal(url: string): Promise<IpcResult<{ opened: boolean }>> {
    const bridge = getBridge();
    return bridge ? bridge.system.openExternal(url) : unavailableResult();
  },

  async setTitleBarTheme(theme: ThemeMode): Promise<IpcResult<{ applied: boolean }>> {
    const bridge = getBridge();
    return bridge ? bridge.system.setTitleBarTheme(theme) : unavailableResult();
  },

  async getSettings(): Promise<IpcResult<AppSettings>> {
    const bridge = getBridge();
    return bridge ? bridge.settings.get() : unavailableResult();
  },

  async updateSettings(patch: AppSettingsPatch): Promise<IpcResult<AppSettings>> {
    const bridge = getBridge();
    return bridge ? bridge.settings.update(patch) : unavailableResult();
  },

  async listPlatformCapabilities(): Promise<IpcResult<PlatformStatusSummary[]>> {
    const bridge = getBridge();
    return bridge ? bridge.platform.listCapabilities() : unavailableResult();
  },

  async querySearch(
    keyword: string,
    options?: SearchOptions,
  ): Promise<IpcResult<AggregatedSearchResponse>> {
    const bridge = getBridge();
    return bridge ? bridge.search.query(keyword, options) : unavailableResult();
  },

  async getPlayerState(): Promise<IpcResult<PlayerState>> {
    const bridge = getBridge();
    return bridge ? bridge.player.getState() : unavailableResult();
  },

  async playTrack(track: UnifiedTrack): Promise<IpcResult<PlayResult>> {
    const bridge = getBridge();
    return bridge ? bridge.player.playTrack(track) : unavailableResult();
  },

  onGlobalShortcut(callback: (action: GlobalShortcutAction) => void): () => void {
    const bridge = getBridge();
    if (!bridge) return () => {};
    return bridge.player.onGlobalShortcut(callback);
  },

  async getLibraryOverview(): Promise<IpcResult<LibraryOverview>> {
    const bridge = getBridge();
    return bridge ? bridge.library.getOverview() : unavailableResult();
  },

  async pickAndScanLocalFolders(): Promise<IpcResult<LocalScanResult>> {
    const bridge = getBridge();
    return bridge ? bridge.library.pickAndScanFolders() : unavailableResult();
  },

  async listLocalTracks(): Promise<IpcResult<ScannedLocalTrack[]>> {
    const bridge = getBridge();
    return bridge ? bridge.library.listLocalTracks() : unavailableResult();
  },

  async listFavorites(): Promise<IpcResult<FavoriteWithPlayback[]>> {
    const bridge = getBridge();
    return bridge ? bridge.library.listFavorites() : unavailableResult();
  },

  async toggleFavorite(track: UnifiedTrack): Promise<IpcResult<{ favorited: boolean }>> {
    const bridge = getBridge();
    return bridge ? bridge.library.toggleFavorite(track) : unavailableResult();
  },

  async listPlaylists(): Promise<IpcResult<Playlist[]>> {
    const bridge = getBridge();
    return bridge ? bridge.library.listPlaylists() : unavailableResult();
  },

  async createPlaylist(name: string, description?: string): Promise<IpcResult<Playlist>> {
    const bridge = getBridge();
    return bridge ? bridge.library.createPlaylist(name, description) : unavailableResult();
  },

  async renamePlaylist(
    playlistId: string,
    name: string,
    description?: string,
  ): Promise<IpcResult<Playlist>> {
    const bridge = getBridge();
    return bridge
      ? bridge.library.renamePlaylist(playlistId, name, description)
      : unavailableResult();
  },

  async deletePlaylist(playlistId: string): Promise<IpcResult<{ deleted: boolean }>> {
    const bridge = getBridge();
    return bridge ? bridge.library.deletePlaylist(playlistId) : unavailableResult();
  },

  async listPlaylistTracks(playlistId: string): Promise<IpcResult<TrackWithPlayback[]>> {
    const bridge = getBridge();
    return bridge ? bridge.library.listPlaylistTracks(playlistId) : unavailableResult();
  },

  async addToPlaylist(
    playlistId: string,
    track: UnifiedTrack,
  ): Promise<IpcResult<{ added: boolean }>> {
    const bridge = getBridge();
    return bridge ? bridge.library.addToPlaylist(playlistId, track) : unavailableResult();
  },

  async removeFromPlaylist(
    playlistId: string,
    trackId: string,
  ): Promise<IpcResult<{ removed: boolean }>> {
    const bridge = getBridge();
    return bridge ? bridge.library.removeFromPlaylist(playlistId, trackId) : unavailableResult();
  },

  async reorderPlaylist(
    playlistId: string,
    trackIds: string[],
  ): Promise<IpcResult<{ reordered: boolean }>> {
    const bridge = getBridge();
    return bridge ? bridge.library.reorderPlaylist(playlistId, trackIds) : unavailableResult();
  },

  async listHistory(limit?: number): Promise<IpcResult<HistoryWithPlayback[]>> {
    const bridge = getBridge();
    return bridge ? bridge.library.listHistory(limit) : unavailableResult();
  },

  async recordPlay(track: UnifiedTrack): Promise<IpcResult<{ recorded: boolean }>> {
    const bridge = getBridge();
    return bridge ? bridge.library.recordPlay(track) : unavailableResult();
  },

  async listSearchHistory(): Promise<IpcResult<SearchHistoryEntry[]>> {
    const bridge = getBridge();
    return bridge ? bridge.library.listSearchHistory() : unavailableResult();
  },

  async recordSearch(keyword: string): Promise<IpcResult<SearchHistoryEntry>> {
    const bridge = getBridge();
    return bridge ? bridge.library.recordSearch(keyword) : unavailableResult();
  },

  async clearSearchHistory(): Promise<IpcResult<{ cleared: boolean }>> {
    const bridge = getBridge();
    return bridge ? bridge.library.clearSearchHistory() : unavailableResult();
  },
};
