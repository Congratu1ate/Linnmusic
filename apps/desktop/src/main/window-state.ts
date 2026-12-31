export interface DisplayWorkArea {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface WindowState {
  /** Top-left position; undefined lets the OS place/center the window. */
  readonly x: number | undefined;
  readonly y: number | undefined;
  readonly width: number;
  readonly height: number;
  readonly isMaximized: boolean;
}

export const DEFAULT_WINDOW_WIDTH = 1280;
export const DEFAULT_WINDOW_HEIGHT = 820;
export const MIN_WINDOW_WIDTH = 1024;
export const MIN_WINDOW_HEIGHT = 680;
/** Minimum visible area required before trusting a stored window position. */
export const MIN_VISIBLE_WIDTH = 100;
export const MIN_VISIBLE_HEIGHT = 48;

export const DEFAULT_WINDOW_STATE: WindowState = {
  x: undefined,
  y: undefined,
  width: DEFAULT_WINDOW_WIDTH,
  height: DEFAULT_WINDOW_HEIGHT,
  isMaximized: false,
};

export interface WindowVisibilitySnapshot {
  readonly isDestroyed: boolean;
  readonly isMinimized: boolean;
  readonly isVisible: boolean;
}

/**
 * Whether the current window bounds are safe to persist. Minimized or hidden
 * (tray) states must not overwrite the last known normal bounds.
 */
export function shouldCaptureWindowState(snapshot: WindowVisibilitySnapshot): boolean {
  return !snapshot.isDestroyed && !snapshot.isMinimized && snapshot.isVisible;
}

function asFiniteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function resolveDimension(value: unknown, fallback: number, minimum: number): number {
  const numeric = asFiniteNumber(value);
  if (numeric === undefined) return fallback;
  const rounded = Math.round(numeric);
  return rounded < minimum ? fallback : rounded;
}

function isReachableAt(
  x: number,
  y: number,
  width: number,
  height: number,
  workAreas: readonly DisplayWorkArea[],
): boolean {
  return workAreas.some((area) => {
    if (
      !Number.isFinite(area.x) ||
      !Number.isFinite(area.y) ||
      !Number.isFinite(area.width) ||
      !Number.isFinite(area.height) ||
      area.width <= 0 ||
      area.height <= 0
    ) {
      return false;
    }
    const visibleWidth = Math.min(x + width, area.x + area.width) - Math.max(x, area.x);
    const visibleHeight = Math.min(y + height, area.y + area.height) - Math.max(y, area.y);
    return (
      visibleWidth >= Math.min(MIN_VISIBLE_WIDTH, width) &&
      visibleHeight >= Math.min(MIN_VISIBLE_HEIGHT, height)
    );
  });
}

/**
 * Pure validation of a persisted window state:
 * - non-numeric or too-small dimensions fall back to the default size;
 * - positions that no longer leave enough of the window on any display work
 *   area are dropped (window is centered by the OS);
 * - anything that is not an object falls back to the default state.
 */
export function resolveWindowState(
  value: unknown,
  workAreas: readonly DisplayWorkArea[],
): WindowState {
  if (typeof value !== 'object' || value === null) {
    return { ...DEFAULT_WINDOW_STATE };
  }
  const record = value as Record<string, unknown>;
  const width = resolveDimension(record.width, DEFAULT_WINDOW_WIDTH, MIN_WINDOW_WIDTH);
  const height = resolveDimension(record.height, DEFAULT_WINDOW_HEIGHT, MIN_WINDOW_HEIGHT);
  const isMaximized = record.isMaximized === true;

  const rawX = asFiniteNumber(record.x);
  const rawY = asFiniteNumber(record.y);
  let x: number | undefined;
  let y: number | undefined;
  if (rawX !== undefined && rawY !== undefined) {
    const roundedX = Math.round(rawX);
    const roundedY = Math.round(rawY);
    if (isReachableAt(roundedX, roundedY, width, height, workAreas)) {
      x = roundedX;
      y = roundedY;
    }
  }

  return { x, y, width, height, isMaximized };
}

/** Parse persisted JSON; corrupted content falls back to the default state. */
export function parseWindowState(raw: string, workAreas: readonly DisplayWorkArea[]): WindowState {
  try {
    const parsed: unknown = JSON.parse(raw);
    return resolveWindowState(parsed, workAreas);
  } catch {
    return { ...DEFAULT_WINDOW_STATE };
  }
}
