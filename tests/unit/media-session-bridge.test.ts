// @vitest-environment jsdom
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedTrack } from '@linnmusic/shared';
import MediaSessionBridge from '@/components/MediaSessionBridge.vue';
import { usePlayerStore } from '@/stores/player.store';

type Handler = (() => void) | null;

class FakeMediaSession {
  metadata: unknown = null;
  playbackState = 'none';
  handlers = new Map<string, Handler>();

  setActionHandler(action: string, handler: Handler): void {
    this.handlers.set(action, handler);
  }
}

class FakeMediaMetadata {
  title = '';
  artist = '';
  album = '';

  constructor(init: { title?: string; artist?: string; album?: string }) {
    this.title = init.title ?? '';
    this.artist = init.artist ?? '';
    this.album = init.album ?? '';
  }
}

const track: UnifiedTrack = {
  id: 'local:test',
  title: 'Test Song',
  artists: ['Artist A'],
  platform: 'local',
  platformTrackId: '/music/test.mp3',
  availability: 'playable',
};

const ACTIONS = ['play', 'pause', 'previoustrack', 'nexttrack'] as const;

describe('MediaSessionBridge', () => {
  let session: FakeMediaSession;

  beforeEach(() => {
    setActivePinia(createPinia());
    session = new FakeMediaSession();
    vi.stubGlobal('navigator', { mediaSession: session });
    vi.stubGlobal('MediaMetadata', FakeMediaMetadata);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('syncs metadata and playback state and wires handlers to existing player actions', async () => {
    const store = usePlayerStore();
    const playSpy = vi.spyOn(store, 'play').mockImplementation(() => {});
    const pauseSpy = vi.spyOn(store, 'pause').mockImplementation(() => {});
    const previousSpy = vi.spyOn(store, 'previous').mockImplementation(() => {});
    const nextSpy = vi.spyOn(store, 'next').mockImplementation(() => {});
    const wrapper = mount(MediaSessionBridge);

    // No current track: handlers and metadata are cleared.
    expect(session.metadata).toBeNull();
    for (const action of ACTIONS) {
      expect(session.handlers.get(action)).toBeNull();
    }

    store.player.currentTrack = track;
    store.player.status = 'playing';
    await nextTick();

    expect(session.metadata).toMatchObject({
      title: 'Test Song',
      artist: 'Artist A',
      album: '',
    });
    expect(session.playbackState).toBe('playing');

    (session.handlers.get('play') as () => void)();
    (session.handlers.get('pause') as () => void)();
    (session.handlers.get('previoustrack') as () => void)();
    (session.handlers.get('nexttrack') as () => void)();
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(pauseSpy).toHaveBeenCalledTimes(1);
    expect(previousSpy).toHaveBeenCalledTimes(1);
    expect(nextSpy).toHaveBeenCalledTimes(1);

    store.player.status = 'paused';
    await nextTick();
    expect(session.playbackState).toBe('paused');

    store.player.status = 'idle';
    await nextTick();
    expect(session.playbackState).toBe('none');

    // Clearing the current track clears handlers and metadata too.
    store.player.currentTrack = null;
    await nextTick();
    expect(session.metadata).toBeNull();
    expect(session.playbackState).toBe('none');
    for (const action of ACTIONS) {
      expect(session.handlers.get(action)).toBeNull();
    }

    wrapper.unmount();
  });

  it('clears handlers and metadata when unmounted with an active track', async () => {
    const store = usePlayerStore();
    const wrapper = mount(MediaSessionBridge);

    store.player.currentTrack = track;
    store.player.status = 'playing';
    await nextTick();
    expect(session.metadata).not.toBeNull();
    expect(session.handlers.get('play')).not.toBeNull();

    wrapper.unmount();
    expect(session.metadata).toBeNull();
    expect(session.playbackState).toBe('none');
    for (const action of ACTIONS) {
      expect(session.handlers.get(action)).toBeNull();
    }
  });

  it('is a safe no-op when the Media Session API is unavailable', async () => {
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('MediaMetadata', undefined);
    const store = usePlayerStore();
    const wrapper = mount(MediaSessionBridge);

    store.player.currentTrack = track;
    store.player.status = 'playing';
    await nextTick();

    expect(() => wrapper.unmount()).not.toThrow();
  });
});
