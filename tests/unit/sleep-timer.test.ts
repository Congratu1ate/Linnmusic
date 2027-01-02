import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SLEEP_TIMER_PRESETS,
  createSleepTimer,
  formatSleepTimerRemaining,
  nextSleepTimerMinutes,
  sleepTimerDurationMs,
  type SleepTimerState,
} from '../../apps/desktop/src/renderer/src/services/sleep-timer';

describe('sleep timer presets and formatting', () => {
  it('cycles off -> 15 -> 30 -> 60 -> off', () => {
    expect([...SLEEP_TIMER_PRESETS]).toEqual([0, 15, 30, 60]);
    expect(nextSleepTimerMinutes(0)).toBe(15);
    expect(nextSleepTimerMinutes(15)).toBe(30);
    expect(nextSleepTimerMinutes(30)).toBe(60);
    expect(nextSleepTimerMinutes(60)).toBe(0);
    expect(nextSleepTimerMinutes('bad')).toBe(15);
  });

  it('computes durations for valid presets only and formats remaining time', () => {
    expect(sleepTimerDurationMs(0)).toBe(0);
    expect(sleepTimerDurationMs(15)).toBe(15 * 60_000);
    expect(sleepTimerDurationMs(30)).toBe(30 * 60_000);
    expect(sleepTimerDurationMs(60)).toBe(60 * 60_000);
    expect(sleepTimerDurationMs(45)).toBe(0);
    expect(formatSleepTimerRemaining(0)).toBe('00:00');
    expect(formatSleepTimerRemaining(15 * 60_000)).toBe('15:00');
    expect(formatSleepTimerRemaining(61_000)).toBe('01:01');
    expect(formatSleepTimerRemaining(1_500)).toBe('00:02');
    expect(formatSleepTimerRemaining(undefined)).toBe('00:00');
  });
});

describe('sleep timer controller', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down remaining time and calls onExpire (pause) exactly once at expiry', () => {
    const changes: SleepTimerState[] = [];
    const onExpire = vi.fn();
    const timer = createSleepTimer({
      onChange: (state) => changes.push(state),
      onExpire,
    });

    expect(timer.getState()).toEqual({ minutes: 0, remainingMs: 0 });
    expect(timer.cycle()).toEqual({ minutes: 15, remainingMs: 15 * 60_000 });
    expect(onExpire).not.toHaveBeenCalled();

    vi.advanceTimersByTime(60_000);
    expect(timer.getState()).toEqual({ minutes: 15, remainingMs: 14 * 60_000 });
    expect(changes.at(-1)).toEqual({ minutes: 15, remainingMs: 14 * 60_000 });

    vi.advanceTimersByTime(14 * 60_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(timer.getState()).toEqual({ minutes: 0, remainingMs: 0 });

    vi.advanceTimersByTime(60 * 60_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('clears the old timer when switching presets and cycles 60 -> off', () => {
    const onExpire = vi.fn();
    const timer = createSleepTimer({ onExpire });

    expect(timer.cycle().minutes).toBe(15);
    vi.advanceTimersByTime(5 * 60_000);
    expect(timer.getState()).toEqual({ minutes: 15, remainingMs: 10 * 60_000 });

    expect(timer.cycle()).toEqual({ minutes: 30, remainingMs: 30 * 60_000 });
    // The old 15-minute deadline has passed; the new 30-minute timer must survive.
    vi.advanceTimersByTime(10 * 60_000);
    expect(onExpire).not.toHaveBeenCalled();
    expect(timer.getState()).toEqual({ minutes: 30, remainingMs: 20 * 60_000 });

    expect(timer.cycle().minutes).toBe(60);
    expect(timer.getState().remainingMs).toBe(60 * 60_000);
    vi.advanceTimersByTime(20 * 60_000);
    expect(onExpire).not.toHaveBeenCalled();
    expect(timer.getState().remainingMs).toBe(40 * 60_000);

    expect(timer.cycle()).toEqual({ minutes: 0, remainingMs: 0 });
    vi.advanceTimersByTime(120 * 60_000);
    expect(onExpire).not.toHaveBeenCalled();
    expect(timer.getState()).toEqual({ minutes: 0, remainingMs: 0 });
  });

  it('cancels an active timer without expiring', () => {
    const onExpire = vi.fn();
    const timer = createSleepTimer({ onExpire });
    timer.cycle();
    vi.advanceTimersByTime(5 * 60_000);

    expect(timer.cancel()).toEqual({ minutes: 0, remainingMs: 0 });
    vi.advanceTimersByTime(60 * 60_000);
    expect(onExpire).not.toHaveBeenCalled();
    expect(timer.getState()).toEqual({ minutes: 0, remainingMs: 0 });
  });

  it('dispose clears a running timer and prevents later expiry', () => {
    const onExpire = vi.fn();
    const timer = createSleepTimer({ onExpire });
    timer.cycle();
    vi.advanceTimersByTime(5 * 60_000);

    timer.dispose();
    vi.advanceTimersByTime(120 * 60_000);
    expect(onExpire).not.toHaveBeenCalled();
    expect(timer.getState()).toEqual({ minutes: 0, remainingMs: 0 });
  });
});
