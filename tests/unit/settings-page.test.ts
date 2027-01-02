// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { mount } from '@vue/test-utils';
import type { PlatformStatusSummary } from '@linnmusic/shared';
import SettingsPage from '@/pages/SettingsPage.vue';
import { useAppStore } from '@/stores/app.store';

const spotify: PlatformStatusSummary = {
  id: 'spotify',
  name: 'Spotify',
  regionScope: 'global',
  priority: 'P1',
  verificationStatus: 'unverified',
  capabilities: {
    searchTracks: false,
    searchArtists: false,
    searchAlbums: false,
    searchPlaylists: false,
    metadata: false,
    playback: false,
    oauth: false,
  },
  notes: 'test',
};

describe('SettingsPage preference controls', () => {
  it('updates minimize-to-tray and default search platforms through the app store', async () => {
    setActivePinia(createPinia());
    const store = useAppStore();
    store.platforms = [spotify];
    const wrapper = mount(SettingsPage);
    await nextTick();

    const trayButton = wrapper.get('[data-testid="settings-minimize-to-tray"]');
    expect(trayButton.text()).toContain('OFF');
    await trayButton.trigger('click');
    await nextTick();
    expect(store.settings.minimizeToTray).toBe(true);
    expect(wrapper.get('[data-testid="settings-minimize-to-tray"]').text()).toContain('ON');

    const launchButton = wrapper.get('[data-testid="settings-launch-at-login"]');
    expect(launchButton.text()).toContain('OFF');
    await launchButton.trigger('click');
    await nextTick();
    expect(store.settings.launchAtLogin).toBe(true);
    expect(wrapper.get('[data-testid="settings-launch-at-login"]').text()).toContain('ON');

    const platformButton = wrapper.get('[data-testid="settings-platform-spotify"]');
    await platformButton.trigger('click');
    await nextTick();
    expect(store.settings.defaultSearchPlatforms).toEqual(['spotify']);

    await wrapper.get('[data-testid="settings-platform-spotify"]').trigger('click');
    await nextTick();
    expect(store.settings.defaultSearchPlatforms).toEqual([]);

    // About section must be honest while no system info is available.
    expect(wrapper.get('[data-testid="about-version-app"]').text()).toContain('不可用');
    expect(wrapper.get('[data-testid="about-version-electron"]').text()).toContain('不可用');
    expect(wrapper.find('[data-testid="about-unavailable"]').exists()).toBe(true);

    // With real IPC-provided system info, the About section shows those exact values.
    store.systemInfo = {
      appName: 'Linnmusic',
      appVersion: '9.9.9',
      platform: 'win32',
      arch: 'x64',
      electronVersion: '1.2.3',
      nodeVersion: '4.5.6',
      chromeVersion: '7.8.9',
      security: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        safeStorageAvailable: true,
      },
    };
    await nextTick();
    expect(wrapper.get('[data-testid="about-version-app"]').text()).toContain('9.9.9');
    expect(wrapper.get('[data-testid="about-version-electron"]').text()).toContain('1.2.3');
    expect(wrapper.get('[data-testid="about-version-chrome"]').text()).toContain('7.8.9');
    expect(wrapper.get('[data-testid="about-version-node"]').text()).toContain('4.5.6');
    expect(wrapper.find('[data-testid="about-unavailable"]').exists()).toBe(false);

    // Settings button opens the shortcut help panel state (not persisted).
    expect(store.shortcutHelpOpen).toBe(false);
    await wrapper.get('[data-testid="settings-shortcut-help"]').trigger('click');
    expect(store.shortcutHelpOpen).toBe(true);
  });
});
