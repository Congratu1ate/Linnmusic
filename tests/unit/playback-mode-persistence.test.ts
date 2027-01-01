import { describe, expect, it } from 'vitest';
import { normalizeRepeatMode, normalizeShuffle } from '@linnmusic/shared';
import {
  createDebouncedPlaybackModeSaver,
  restorePlaybackMode,
  type PlaybackModePatch,
  type PlaybackModeScheduler,
  type PlaybackModeTarget,
} from '../../apps/desktop/src/renderer/src/services/playback-mode-persistence';

function createFakeScheduler(): {
  scheduler: PlaybackModeScheduler;
  runPending: () => void;
  pendingCount: () => number;
} {
  let nextId = 1;
  const callbacks = new Map<number, () => void>();
  return {
    scheduler: {
      setTimeout(callback) {
        const id = nextId++;
        callbacks.set(id, callback);
        return id;
      },
      clearTimeout(handle) {
        callbacks.delete(handle as number);
      },
    },
    runPending() {
      for (const [id, callback] of [...callbacks]) {
        callbacks.delete(id);
        callback();
      }
    },
    pendingCount: () => callbacks.size,
  };
}

describe('repeatMode and shuffle normalization', () => {
  it('keeps valid repeat modes and normalizes invalid or missing values to off', () => {
    expect(normalizeRepeatMode('off')).toBe('off');
    expect(normalizeRepeatMode('all')).toBe('all');
    expect(normalizeRepeatMode('one')).toBe('one');
    expect(normalizeRepeatMode('loop')).toBe('off');
    expect(normalizeRepeatMode(undefined)).toBe('off');
    expect(normalizeRepeatMode(null)).toBe('off');
    expect(normalizeRepeatMode(1)).toBe('off');
  });

  it('keeps boolean shuffle values and normalizes invalid or missing values to false', () => {
    expect(normalizeShuffle(true)).toBe(true);
    expect(normalizeShuffle(false)).toBe(false);
    expect(normalizeShuffle(undefined)).toBe(false);
    expect(normalizeShuffle('true')).toBe(false);
    expect(normalizeShuffle(1)).toBe(false);
  });
});

describe('startup playback mode restore', () => {
  it('applies the persisted repeat mode and shuffle to the player', () => {
    const calls: Array<[string, unknown]> = [];
    const target: PlaybackModeTarget = {
      setRepeatMode: (mode) => calls.push(['repeatMode', mode]),
      setShuffle: (shuffle) => calls.push(['shuffle', shuffle]),
    };
    expect(restorePlaybackMode({ repeatMode: 'one', shuffle: true }, target)).toEqual({
      repeatMode: 'one',
      shuffle: true,
    });
    expect(calls).toEqual([
      ['repeatMode', 'one'],
      ['shuffle', true],
    ]);
  });

  it('restores off/false when settings are missing or invalid', () => {
    const calls: Array<[string, unknown]> = [];
    const target: PlaybackModeTarget = {
      setRepeatMode: (mode) => calls.push(['repeatMode', mode]),
      setShuffle: (shuffle) => calls.push(['shuffle', shuffle]),
    };
    expect(restorePlaybackMode(undefined, target)).toEqual({ repeatMode: 'off', shuffle: false });
    expect(restorePlaybackMode({ repeatMode: 'loop', shuffle: 'yes' }, target)).toEqual({
      repeatMode: 'off',
      shuffle: false,
    });
    expect(calls).toEqual([
      ['repeatMode', 'off'],
      ['shuffle', false],
      ['repeatMode', 'off'],
      ['shuffle', false],
    ]);
  });
});

describe('debounced playback mode persistence', () => {
  it('merges rapid repeat/shuffle changes and saves one patch with the latest values', () => {
    const fake = createFakeScheduler();
    const saved: PlaybackModePatch[] = [];
    const saver = createDebouncedPlaybackModeSaver((patch) => saved.push(patch), {
      scheduler: fake.scheduler,
    });

    saver.queue({ repeatMode: 'all' });
    saver.queue({ repeatMode: 'one', shuffle: true });
    saver.queue({ shuffle: false });
    saver.queue({ shuffle: true });
    expect(saved).toEqual([]);
    expect(fake.pendingCount()).toBe(1);
    fake.runPending();
    expect(saved).toEqual([{ repeatMode: 'one', shuffle: true }]);
    expect(fake.pendingCount()).toBe(0);
  });

  it('does not resave unchanged values and can later save new changes', () => {
    const fake = createFakeScheduler();
    const saved: PlaybackModePatch[] = [];
    const saver = createDebouncedPlaybackModeSaver((patch) => saved.push(patch), {
      scheduler: fake.scheduler,
    });

    saver.queue({ repeatMode: 'all', shuffle: true });
    fake.runPending();
    expect(saved).toEqual([{ repeatMode: 'all', shuffle: true }]);
    saver.queue({ repeatMode: 'all', shuffle: true });
    fake.runPending();
    expect(saved).toEqual([{ repeatMode: 'all', shuffle: true }]);

    saver.queue({ shuffle: false });
    fake.runPending();
    expect(saved).toEqual([{ repeatMode: 'all', shuffle: true }, { shuffle: false }]);
  });

  it('flushes immediately, cancels pending saves, and normalizes invalid input', () => {
    const fake = createFakeScheduler();
    const saved: PlaybackModePatch[] = [];
    const saver = createDebouncedPlaybackModeSaver((patch) => saved.push(patch), {
      scheduler: fake.scheduler,
    });

    saver.queue({ repeatMode: 'all' });
    saver.flush();
    expect(saved).toEqual([{ repeatMode: 'all' }]);
    expect(fake.pendingCount()).toBe(0);

    saver.queue({ shuffle: true });
    saver.cancel();
    fake.runPending();
    expect(saved).toEqual([{ repeatMode: 'all' }]);

    saver.queue({ repeatMode: 'loop', shuffle: 'yes' });
    fake.runPending();
    expect(saved).toEqual([{ repeatMode: 'all' }, { repeatMode: 'off', shuffle: false }]);
  });
});
