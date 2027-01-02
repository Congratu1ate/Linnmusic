// @vitest-environment jsdom
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScannedLocalTrack } from '@linnmusic/shared';
import { usePlayerStore } from '@/stores/player.store';

class FakeAudio extends EventTarget {
  static instances: FakeAudio[] = [];
  src = '';
  preload = '';
  currentTime = 0;
  duration = 0;
  volume = 1;
  muted = false;
  playbackRate = 1;
  paused = true;
  load = vi.fn();
  play = vi.fn(() => {
    this.paused = false;
    return Promise.resolve();
  });
  pause = vi.fn(() => {
    this.paused = true;
  });
  removeAttribute = vi.fn((name: string) => {
    if (name === 'src') this.src = '';
  });

  constructor() {
    super();
    FakeAudio.instances.push(this);
  }
}

function scannedTrack(id: string): ScannedLocalTrack {
  return {
    id,
    filePath: `C:\\music\\${id}.wav`,
    title: `Track ${id}`,
    artists: ['Artist'],
    format: 'wav',
    fileMissing: false,
    addedAt: new Date(0).toISOString(),
    playbackUrl: `file:///C:/music/${id}.wav`,
  };
}

describe('player store audio playbackRate', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    FakeAudio.instances = [];
    vi.stubGlobal('Audio', FakeAudio);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sets audio.playbackRate and preserves it across track switches/new audio loads', () => {
    const store = usePlayerStore();
    store.setPlaybackRate(1.5);
    const audio = FakeAudio.instances[0];
    expect(audio).toBeDefined();
    expect(store.player.playbackRate).toBe(1.5);
    expect(audio?.playbackRate).toBe(1.5);

    store.setPlaybackRate(3);
    expect(store.player.playbackRate).toBe(1);
    expect(audio?.playbackRate).toBe(1);
    store.setPlaybackRate(1.25);

    store.playLocalTracks([scannedTrack('a'), scannedTrack('b')], 0);
    expect(store.player.currentTrack?.id).toBe('a');
    expect(store.player.playbackRate).toBe(1.25);
    expect(audio?.src).toContain('a.wav');
    expect(audio?.playbackRate).toBe(1.25);

    store.next();
    expect(store.player.currentTrack?.id).toBe('b');
    expect(audio?.src).toContain('b.wav');
    expect(audio?.load).toHaveBeenCalled();
    expect(store.player.playbackRate).toBe(1.25);
    expect(audio?.playbackRate).toBe(1.25);

    store.setPlaybackRate(0.75);
    expect(store.player.playbackRate).toBe(0.75);
    expect(audio?.playbackRate).toBe(0.75);
  });
});
