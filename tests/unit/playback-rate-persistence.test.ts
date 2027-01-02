import { describe, expect, it } from 'vitest';
import {
  PLAYBACK_RATE_PRESETS,
  nextPlaybackRatePreset,
  normalizePlaybackRate,
} from '@linnmusic/shared';
import {
  createDebouncedPlaybackRateSaver,
  restorePlaybackRate,
  type PlaybackRateScheduler,
} from '../../apps/desktop/src/renderer/src/services/playback-rate-persistence';

function createFakeScheduler(): {
  scheduler: PlaybackRateScheduler;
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

describe('playbackRate normalization', () => {
  it('keeps valid 0.5..2.0 values, snaps to 0.05, and falls back to 1 for invalid values', () => {
    expect(normalizePlaybackRate(0.5)).toBe(0.5);
    expect(normalizePlaybackRate(1)).toBe(1);
    expect(normalizePlaybackRate(2)).toBe(2);
    expect(normalizePlaybackRate(1.25)).toBe(1.25);
    expect(normalizePlaybackRate(1.02)).toBe(1);
    expect(normalizePlaybackRate(1.03)).toBe(1.05);
    expect(normalizePlaybackRate(1.98)).toBe(2);
    expect(normalizePlaybackRate(0.4)).toBe(1);
    expect(normalizePlaybackRate(2.01)).toBe(1);
    expect(normalizePlaybackRate('1.5')).toBe(1);
    expect(normalizePlaybackRate(Number.NaN)).toBe(1);
    expect(normalizePlaybackRate(Number.POSITIVE_INFINITY)).toBe(1);
    expect(normalizePlaybackRate(undefined)).toBe(1);
    expect(normalizePlaybackRate(null)).toBe(1);
  });

  it('cycles through the UI presets and wraps 2x back to 0.5x', () => {
    expect([...PLAYBACK_RATE_PRESETS]).toEqual([0.5, 0.75, 1, 1.25, 1.5, 2]);
    expect(nextPlaybackRatePreset(0.5)).toBe(0.75);
    expect(nextPlaybackRatePreset(1)).toBe(1.25);
    expect(nextPlaybackRatePreset(1.5)).toBe(2);
    expect(nextPlaybackRatePreset(2)).toBe(0.5);
    expect(nextPlaybackRatePreset(1.02)).toBe(1.25);
  });
});

describe('startup playback rate restore', () => {
  it('applies the persisted playbackRate to the player', () => {
    const calls: number[] = [];
    const restored = restorePlaybackRate(
      { playbackRate: 1.25 },
      { setPlaybackRate: (rate) => calls.push(rate) },
    );
    expect(restored).toBe(1.25);
    expect(calls).toEqual([1.25]);
  });

  it('restores the default 1 when settings are missing or invalid', () => {
    const calls: number[] = [];
    const target = { setPlaybackRate: (rate: number) => calls.push(rate) };
    expect(restorePlaybackRate(undefined, target)).toBe(1);
    expect(restorePlaybackRate({}, target)).toBe(1);
    expect(restorePlaybackRate({ playbackRate: 3 }, target)).toBe(1);
    expect(restorePlaybackRate({ playbackRate: 'fast' }, target)).toBe(1);
    expect(calls).toEqual([1, 1, 1, 1]);
  });
});

describe('debounced playback rate persistence', () => {
  it('saves only the latest value once after rapid preset cycling', () => {
    const fake = createFakeScheduler();
    const saved: number[] = [];
    const saver = createDebouncedPlaybackRateSaver((rate) => saved.push(rate), {
      scheduler: fake.scheduler,
    });

    saver.queue(1.25);
    saver.queue(1.5);
    saver.queue(0.75);
    expect(saved).toEqual([]);
    expect(fake.pendingCount()).toBe(1);
    fake.runPending();
    expect(saved).toEqual([0.75]);
    expect(fake.pendingCount()).toBe(0);
  });

  it('does not resave the already persisted value and saves later changes', () => {
    const fake = createFakeScheduler();
    const saved: number[] = [];
    const saver = createDebouncedPlaybackRateSaver((rate) => saved.push(rate), {
      scheduler: fake.scheduler,
    });

    saver.queue(1.25);
    fake.runPending();
    saver.queue(1.25);
    expect(fake.pendingCount()).toBe(0);
    fake.runPending();
    expect(saved).toEqual([1.25]);

    saver.queue(1.5);
    fake.runPending();
    expect(saved).toEqual([1.25, 1.5]);
  });

  it('flushes immediately, cancels pending saves, and normalizes invalid input', () => {
    const fake = createFakeScheduler();
    const saved: number[] = [];
    const saver = createDebouncedPlaybackRateSaver((rate) => saved.push(rate), {
      scheduler: fake.scheduler,
    });

    saver.queue(1.25);
    saver.flush();
    expect(saved).toEqual([1.25]);
    expect(fake.pendingCount()).toBe(0);

    saver.queue(1.5);
    saver.cancel();
    fake.runPending();
    expect(saved).toEqual([1.25]);

    saver.queue(3);
    fake.runPending();
    expect(saved).toEqual([1.25, 1]);
  });
});
