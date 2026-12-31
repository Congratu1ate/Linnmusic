import { describe, expect, it } from 'vitest';
import { normalizeDefaultVolume } from '@linnmusic/shared';
import {
  createDebouncedVolumeSaver,
  restorePlayerVolume,
  type VolumeDebounceScheduler,
} from '../../apps/desktop/src/renderer/src/services/volume-persistence';

function createFakeScheduler(): {
  scheduler: VolumeDebounceScheduler;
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

describe('defaultVolume normalization', () => {
  it('keeps valid 0..1 volumes and falls back to the existing 0.8 default', () => {
    expect(normalizeDefaultVolume(0)).toBe(0);
    expect(normalizeDefaultVolume(0.35)).toBe(0.35);
    expect(normalizeDefaultVolume(1)).toBe(1);
    expect(normalizeDefaultVolume(undefined)).toBe(0.8);
    expect(normalizeDefaultVolume(null)).toBe(0.8);
    expect(normalizeDefaultVolume(-0.01)).toBe(0.8);
    expect(normalizeDefaultVolume(1.01)).toBe(0.8);
    expect(normalizeDefaultVolume('0.5')).toBe(0.8);
    expect(normalizeDefaultVolume(Number.NaN)).toBe(0.8);
    expect(normalizeDefaultVolume(Number.POSITIVE_INFINITY)).toBe(0.8);
  });
});

describe('startup volume restore', () => {
  it('applies the persisted defaultVolume to the player', () => {
    const calls: number[] = [];
    const restored = restorePlayerVolume(
      { defaultVolume: 0.25 },
      { setVolume: (volume) => calls.push(volume) },
    );
    expect(restored).toBe(0.25);
    expect(calls).toEqual([0.25]);
  });

  it('restores the existing 0.8 default when settings are missing or invalid', () => {
    const calls: number[] = [];
    const target = { setVolume: (volume: number) => calls.push(volume) };
    expect(restorePlayerVolume(undefined, target)).toBe(0.8);
    expect(restorePlayerVolume({}, target)).toBe(0.8);
    expect(restorePlayerVolume({ defaultVolume: 5 }, target)).toBe(0.8);
    expect(calls).toEqual([0.8, 0.8, 0.8]);
  });
});

describe('debounced volume persistence', () => {
  it('saves only the latest value once after rapid slider changes', () => {
    const fake = createFakeScheduler();
    const saved: number[] = [];
    const saver = createDebouncedVolumeSaver((volume) => saved.push(volume), {
      scheduler: fake.scheduler,
    });

    saver.queue(0.2);
    saver.queue(0.45);
    saver.queue(0.62);
    expect(saved).toEqual([]);
    expect(fake.pendingCount()).toBe(1);

    fake.runPending();
    expect(saved).toEqual([0.62]);
    expect(fake.pendingCount()).toBe(0);
  });

  it('does not resave the already persisted value', () => {
    const fake = createFakeScheduler();
    const saved: number[] = [];
    const saver = createDebouncedVolumeSaver((volume) => saved.push(volume), {
      scheduler: fake.scheduler,
    });

    saver.queue(0.5);
    fake.runPending();
    saver.queue(0.5);
    expect(fake.pendingCount()).toBe(0);
    fake.runPending();
    expect(saved).toEqual([0.5]);

    saver.queue(0.7);
    fake.runPending();
    expect(saved).toEqual([0.5, 0.7]);
  });

  it('flushes immediately, cancels pending saves, and normalizes invalid input', () => {
    const fake = createFakeScheduler();
    const saved: number[] = [];
    const saver = createDebouncedVolumeSaver((volume) => saved.push(volume), {
      scheduler: fake.scheduler,
    });

    saver.queue(0.3);
    saver.flush();
    expect(saved).toEqual([0.3]);
    expect(fake.pendingCount()).toBe(0);

    saver.queue(0.4);
    saver.cancel();
    fake.runPending();
    expect(saved).toEqual([0.3]);

    saver.queue(2);
    fake.runPending();
    expect(saved).toEqual([0.3, 0.8]);
  });
});
