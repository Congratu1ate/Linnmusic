// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { mount } from '@vue/test-utils';
import type { UnifiedTrack } from '@linnmusic/shared';
import LibraryPage from '@/pages/LibraryPage.vue';
import { useLibraryStore } from '@/stores/library.store';
import { usePlayerStore } from '@/stores/player.store';

const track: UnifiedTrack = {
  id: 'local:1',
  title: 'Song 1',
  artists: ['Artist'],
  platform: 'local',
  platformTrackId: '/music/1.mp3',
  availability: 'playable',
};

function setupStore() {
  setActivePinia(createPinia());
  return useLibraryStore();
}

describe('LibraryPage overview', () => {
  it('renders real overview counts and honest empty states', async () => {
    const store = setupStore();
    store.overview = {
      favoritesCount: 0,
      playlistsCount: 2,
      localTracksCount: 5,
      historyCount: 0,
      databaseReady: true,
    };
    store.favorites = [];
    store.history = [];

    const wrapper = mount(LibraryPage);
    await nextTick();

    expect(wrapper.get('[data-testid="library-stat-localTracks"]').text()).toContain('5');
    expect(wrapper.get('[data-testid="library-stat-favorites"]').text()).toContain('0');
    expect(wrapper.get('[data-testid="library-stat-playlists"]').text()).toContain('2');
    expect(wrapper.get('[data-testid="library-favorites-empty"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="library-history-empty"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('还没有播放记录');
  });

  it('shows unavailable values while not ready, then renders recent plays', async () => {
    const store = setupStore();
    store.overview = {
      favoritesCount: 1,
      playlistsCount: 1,
      localTracksCount: 1,
      historyCount: 1,
      databaseReady: false,
    };
    store.favorites = [];
    store.history = [{ id: 'h1', track, playedAt: '2026-12-28T00:00:00.000Z' }];

    const wrapper = mount(LibraryPage);
    await nextTick();

    expect(wrapper.get('[data-testid="library-stat-localTracks"]').text()).toContain('—');
    expect(wrapper.get('[data-testid="library-favorites-not-ready"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="library-recent-history"]').text()).toContain(
      '数据库尚未就绪',
    );

    store.overview = {
      favoritesCount: 1,
      playlistsCount: 1,
      localTracksCount: 1,
      historyCount: 1,
      databaseReady: true,
    };
    store.favorites = [{ track, favoritedAt: '2026-12-28T00:00:00.000Z' }];
    await nextTick();

    expect(wrapper.get('[data-testid="library-stat-localTracks"]').text()).toContain('1');
    expect(wrapper.get('[data-testid="library-recent-history"]').text()).toContain('Song 1');
  });

  it('disables missing favorites and sends playable ones to the player store', async () => {
    const store = setupStore();
    store.overview = {
      favoritesCount: 2,
      playlistsCount: 0,
      localTracksCount: 2,
      historyCount: 0,
      databaseReady: true,
    };
    store.favorites = [
      {
        track,
        favoritedAt: '2026-12-29T00:00:00.000Z',
        playbackUrl: 'file:///C:/music/1.mp3',
      },
      {
        track: { ...track, id: 'local:2', title: 'Song 2' },
        favoritedAt: '2026-12-28T00:00:00.000Z',
      },
    ];
    store.history = [];

    const playerStore = usePlayerStore();
    const playSpy = vi.spyOn(playerStore, 'playStoredTracks').mockImplementation(() => undefined);
    const wrapper = mount(LibraryPage);
    await nextTick();

    const playableButton = wrapper.get('[data-testid="favorite-play-local:1"]');
    const missingButton = wrapper.get('[data-testid="favorite-play-local:2"]');
    expect(playableButton.attributes('disabled')).toBeUndefined();
    expect(missingButton.attributes('disabled')).toBeDefined();

    await playableButton.trigger('click');
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(playSpy.mock.calls[0]?.[1]).toBe(0);
  });
});
