import {
  errResult,
  type AggregatedSearchResponse,
  type AppSettings,
  type AppSettingsPatch,
  type IpcResult,
  type LibraryOverview,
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

  async getLibraryOverview(): Promise<IpcResult<LibraryOverview>> {
    const bridge = getBridge();
    return bridge ? bridge.library.getOverview() : unavailableResult();
  },
};
