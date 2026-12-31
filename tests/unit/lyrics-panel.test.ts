// @vitest-environment jsdom
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { describe, expect, it } from 'vitest';
import type { UnifiedTrack } from '@linnmusic/shared';
import LyricsPanel from '@/components/LyricsPanel.vue';
import { useAppStore } from '@/stores/app.store';
import { usePlayerStore } from '@/stores/player.store';

const localTrack: UnifiedTrack = {
  id: 'local:test',
  title: 'Test Song',
  artists: ['Artist A'],
  platform: 'local',
  platformTrackId: '/music/test.mp3',
  availability: 'playable',
};

const externalTrack: UnifiedTrack = {
  id: 'spotify:test',
  title: 'External Song',
  artists: ['Artist B'],
  platform: 'spotify',
  platformTrackId: 'test',
  availability: 'external_only',
};

describe('LyricsPanel', () => {
  it('switches between the three truthful unavailable states from player/store state', async () => {
    setActivePinia(createPinia());
    const appStore = useAppStore();
    const playerStore = usePlayerStore();
    const wrapper = mount(LyricsPanel, { props: { testId: 'lyrics-test' } });
    const panel = wrapper.get('[data-testid="lyrics-test"]');

    expect(panel.text()).toContain('暂无播放中的曲目，歌词不可用。');

    playerStore.player.currentTrack = localTrack;
    await nextTick();
    expect(panel.text()).toContain('本地曲目暂无歌词来源，歌词不可用。');

    playerStore.player.currentTrack = externalTrack;
    await nextTick();
    expect(panel.text()).toContain('外部平台歌词暂未接通。');

    appStore.settings.locale = 'en-US';
    await nextTick();
    expect(panel.text()).toContain('Lyrics are not connected for external platforms yet.');
  });
});
