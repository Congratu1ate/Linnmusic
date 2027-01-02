export const SLEEP_TIMER_PRESETS = [0, 15, 30, 60] as const;
export type SleepTimerMinutes = (typeof SLEEP_TIMER_PRESETS)[number];
export const SLEEP_TIMER_TICK_MS = 1000;

export interface SleepTimerState {
  readonly minutes: SleepTimerMinutes;
  readonly remainingMs: number;
}

export function sleepTimerDurationMs(minutes: number): number {
  return minutes === 15 || minutes === 30 || minutes === 60 ? minutes * 60_000 : 0;
}

/** Cycles off -> 15 -> 30 -> 60 -> off; invalid/missing input starts from off. */
export function nextSleepTimerMinutes(current: unknown): SleepTimerMinutes {
  const value = typeof current === 'number' && Number.isFinite(current) ? current : 0;
  const next = SLEEP_TIMER_PRESETS.find((preset) => preset > value);
  return next ?? SLEEP_TIMER_PRESETS[0];
}

/** Formats remaining milliseconds as mm:ss (ceil so a partial second still shows). */
export function formatSleepTimerRemaining(remainingMs: unknown): string {
  const safe =
    typeof remainingMs === 'number' && Number.isFinite(remainingMs) ? Math.max(0, remainingMs) : 0;
  const totalSeconds = Math.ceil(safe / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export interface SleepTimerOptions {
  /** Called whenever the selected preset or remaining time changes. */
  readonly onChange?: (state: SleepTimerState) => void;
  /** Called once when the countdown reaches zero (caller pauses playback). */
  readonly onExpire?: () => void;
}

export interface SleepTimerController {
  getState(): SleepTimerState;
  /** Advances to the next preset; switching or reaching off clears the old timer. */
  cycle(): SleepTimerState;
  /** Turns the timer off and clears any pending timeout. */
  cancel(): SleepTimerState;
  /** Clears the timer permanently (component unmount cleanup). */
  dispose(): void;
}

/**
 * Pure, in-memory sleep timer state machine. It owns only the preset, the
 * remaining time and one timeout chain; it has no DOM/Electron/persistence
 * dependency. A single timeout is scheduled at a time, so switching presets
 * or turning the timer off clears the previous one before scheduling anew.
 */
export function createSleepTimer(options: SleepTimerOptions = {}): SleepTimerController {
  let minutes: SleepTimerMinutes = 0;
  let remainingMs = 0;
  let deadline = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;

  const snapshot = (): SleepTimerState => ({ minutes, remainingMs });
  const notify = (): void => {
    options.onChange?.(snapshot());
  };

  function clearTimer(): void {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  }

  function scheduleTick(delayMs: number): void {
    timer = setTimeout(tick, Math.max(1, delayMs));
  }

  function tick(): void {
    timer = undefined;
    if (disposed || minutes === 0) return;
    const left = Math.max(0, deadline - Date.now());
    if (left <= 0) {
      minutes = 0;
      remainingMs = 0;
      notify();
      options.onExpire?.();
      return;
    }
    remainingMs = left;
    notify();
    scheduleTick(Math.min(SLEEP_TIMER_TICK_MS, left));
  }

  function apply(next: SleepTimerMinutes): SleepTimerState {
    if (disposed) return snapshot();
    clearTimer();
    if (next === 0) {
      minutes = 0;
      remainingMs = 0;
      notify();
      return snapshot();
    }
    const duration = sleepTimerDurationMs(next);
    minutes = next;
    deadline = Date.now() + duration;
    remainingMs = duration;
    notify();
    scheduleTick(Math.min(SLEEP_TIMER_TICK_MS, duration));
    return snapshot();
  }

  return {
    getState: snapshot,
    cycle() {
      return apply(nextSleepTimerMinutes(minutes));
    },
    cancel() {
      return apply(0);
    },
    dispose() {
      disposed = true;
      clearTimer();
      minutes = 0;
      remainingMs = 0;
    },
  };
}
