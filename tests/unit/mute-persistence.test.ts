import { describe, expect, it } from 'vitest';
import { normalizeMuted } from '@linnmusic/shared';
import {
  createDebouncedMutedSaver,
  restorePlayerMuted,
  type MuteDebounceScheduler,
} from '../../apps/desktop/src/renderer/src/services/mute-persistence';

function createFakeScheduler(): {
  scheduler: MuteDebounceScheduler;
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

describe('muted normalization', () => {
  it('keeps boolean values and normalizes missing or invalid values to false', () => {
    expect(normalizeMuted(true)).toBe(true);
    expect(normalizeMuted(false)).toBe(false);
    expect(normalizeMuted(undefined)).toBe(false);
    expect(normalizeMuted(null)).toBe(false);
    expect(normalizeMuted('true')).toBe(false);
    expect(normalizeMuted(1)).toBe(false);
    expect(normalizeMuted(0)).toBe(false);
  });
});

describe('startup mute restore', () => {
  it('applies the persisted muted flag to the player', () => {
    const calls: boolean[] = [];
    const restored = restorePlayerMuted(
      { muted: true },
      { setMuted: (muted) => calls.push(muted) },
    );
    expect(restored).toBe(true);
    expect(calls).toEqual([true]);
  });

  it('restores false when settings are missing or invalid', () => {
    const calls: boolean[] = [];
    const target = { setMuted: (muted: boolean) => calls.push(muted) };
    expect(restorePlayerMuted(undefined, target)).toBe(false);
    expect(restorePlayerMuted({}, target)).toBe(false);
    expect(restorePlayerMuted({ muted: 'yes' }, target)).toBe(false);
    expect(calls).toEqual([false, false, false]);
  });
});

describe('debounced muted persistence', () => {
  it('saves only the latest value once after rapid toggle changes', () => {
    const fake = createFakeScheduler();
    const saved: boolean[] = [];
    const saver = createDebouncedMutedSaver((muted) => saved.push(muted), {
      scheduler: fake.scheduler,
    });

    saver.queue(true);
    saver.queue(false);
    saver.queue(true);
    expect(saved).toEqual([]);
    expect(fake.pendingCount()).toBe(1);
    fake.runPending();
    expect(saved).toEqual([true]);
    expect(fake.pendingCount()).toBe(0);
  });

  it('does not resave the already persisted value', () => {
    const fake = createFakeScheduler();
    const saved: boolean[] = [];
    const saver = createDebouncedMutedSaver((muted) => saved.push(muted), {
      scheduler: fake.scheduler,
    });

    saver.queue(true);
    fake.runPending();
    saver.queue(true);
    expect(fake.pendingCount()).toBe(0);
    fake.runPending();
    expect(saved).toEqual([true]);

    saver.queue(false);
    fake.runPending();
    expect(saved).toEqual([true, false]);
  });

  it('flushes immediately, cancels pending saves, and normalizes invalid input', () => {
    const fake = createFakeScheduler();
    const saved: boolean[] = [];
    const saver = createDebouncedMutedSaver((muted) => saved.push(muted), {
      scheduler: fake.scheduler,
    });

    saver.queue(true);
    saver.flush();
    expect(saved).toEqual([true]);
    expect(fake.pendingCount()).toBe(0);

    saver.queue(false);
    saver.cancel();
    fake.runPending();
    expect(saved).toEqual([true]);

    saver.queue('yes');
    fake.runPending();
    expect(saved).toEqual([true, false]);
  });
});
