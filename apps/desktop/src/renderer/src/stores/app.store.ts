import { defineStore } from 'pinia';
import {
  DEFAULT_APP_SETTINGS,
  type AppSettings,
  type AppSettingsPatch,
  type LibraryOverview,
  type Locale,
  type PlatformStatusSummary,
  type SystemInfo,
  type ThemeMode,
} from '@linnmusic/shared';
import { desktopBridge } from '../services/bridge';
import {
  normalizeSearchPlatforms,
  togglePlatformPreference,
} from '../services/settings-preferences';

interface AppStoreState {
  initialized: boolean;
  settings: AppSettings;
  systemInfo: SystemInfo | null;
  platforms: PlatformStatusSummary[];
  libraryOverview: LibraryOverview;
  rightPanelOpen: boolean;
  shortcutHelpOpen: boolean;
  bridgeError: string | null;
}

function applyDocumentPreferences(settings: AppSettings): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.setAttribute('data-theme', settings.theme);
  root.setAttribute('data-reduced-motion', String(settings.reducedMotion));
  root.setAttribute('lang', settings.locale);
}

export const useAppStore = defineStore('app', {
  state: (): AppStoreState => ({
    initialized: false,
    settings: { ...DEFAULT_APP_SETTINGS },
    systemInfo: null,
    platforms: [],
    libraryOverview: {
      favoritesCount: 0,
      playlistsCount: 0,
      localTracksCount: 0,
      historyCount: 0,
      databaseReady: false,
    },
    rightPanelOpen: true,
    shortcutHelpOpen: false,
    bridgeError: null,
  }),
  getters: {
    isZh: (state): boolean => state.settings.locale === 'zh-CN',
    platformOs: (state): SystemInfo['platform'] => state.systemInfo?.platform ?? 'other',
  },
  actions: {
    async initialize(): Promise<void> {
      applyDocumentPreferences(this.settings);
      if (!desktopBridge.isAvailable()) {
        this.initialized = true;
        return;
      }

      const [sysRes, settingsRes, platformsRes, libRes] = await Promise.all([
        desktopBridge.getSystemInfo(),
        desktopBridge.getSettings(),
        desktopBridge.listPlatformCapabilities(),
        desktopBridge.getLibraryOverview(),
      ]);

      if (sysRes.ok) {
        this.systemInfo = sysRes.data;
      } else {
        this.bridgeError = sysRes.error.message;
      }

      if (settingsRes.ok) {
        this.settings = settingsRes.data;
        applyDocumentPreferences(this.settings);
      }

      if (platformsRes.ok) {
        this.platforms = platformsRes.data;
      }

      if (libRes.ok) {
        this.libraryOverview = libRes.data;
      }

      this.initialized = true;
    },

    async updateSettings(patch: AppSettingsPatch): Promise<void> {
      const optimistic: AppSettings = { ...this.settings, ...patch };
      this.settings = optimistic;
      applyDocumentPreferences(optimistic);

      if (!desktopBridge.isAvailable()) {
        return;
      }
      const res = await desktopBridge.updateSettings(patch);
      if (res.ok) {
        this.settings = res.data;
        applyDocumentPreferences(res.data);
      } else {
        this.bridgeError = res.error.message;
      }
    },

    async setTheme(theme: ThemeMode): Promise<void> {
      await this.updateSettings({ theme });
    },

    async setLocale(locale: Locale): Promise<void> {
      await this.updateSettings({ locale });
    },

    async setReducedMotion(reducedMotion: boolean): Promise<void> {
      await this.updateSettings({ reducedMotion });
    },

    async setMinimizeToTray(minimizeToTray: boolean): Promise<void> {
      await this.updateSettings({ minimizeToTray });
    },

    async setLaunchAtLogin(launchAtLogin: boolean): Promise<void> {
      await this.updateSettings({ launchAtLogin });
    },

    async setDefaultSearchPlatforms(platforms: string[]): Promise<void> {
      await this.updateSettings({
        defaultSearchPlatforms: normalizeSearchPlatforms(platforms),
      });
    },

    async toggleDefaultSearchPlatform(platformId: string): Promise<void> {
      await this.setDefaultSearchPlatforms(
        togglePlatformPreference(this.settings.defaultSearchPlatforms, platformId),
      );
    },

    toggleRightPanel(): void {
      this.rightPanelOpen = !this.rightPanelOpen;
    },

    openShortcutHelp(): void {
      this.shortcutHelpOpen = true;
    },

    closeShortcutHelp(): void {
      this.shortcutHelpOpen = false;
    },
  },
});
