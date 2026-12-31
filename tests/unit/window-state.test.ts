import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WINDOW_HEIGHT,
  DEFAULT_WINDOW_STATE,
  DEFAULT_WINDOW_WIDTH,
  parseWindowState,
  resolveWindowState,
  shouldCaptureWindowState,
} from '../../apps/desktop/src/main/window-state';

const workAreas = [{ x: 0, y: 0, width: 1920, height: 1040 }];

describe('window state validation', () => {
  it('accepts a valid on-screen state including the maximized flag', () => {
    const state = resolveWindowState(
      { x: 120, y: 80, width: 1400, height: 900, isMaximized: true },
      workAreas,
    );
    expect(state).toEqual({ x: 120, y: 80, width: 1400, height: 900, isMaximized: true });
  });

  it('falls back to defaults for corrupted or non-object JSON', () => {
    expect(parseWindowState('{ not valid json', workAreas)).toEqual(DEFAULT_WINDOW_STATE);
    expect(parseWindowState('', workAreas)).toEqual(DEFAULT_WINDOW_STATE);
    expect(parseWindowState('null', workAreas)).toEqual(DEFAULT_WINDOW_STATE);
    expect(parseWindowState('42', workAreas)).toEqual(DEFAULT_WINDOW_STATE);
  });

  it('falls back to default size when dimensions are too small or not numeric', () => {
    const tooSmall = resolveWindowState(
      { x: 100, y: 100, width: 300, height: 200, isMaximized: true },
      workAreas,
    );
    expect(tooSmall.width).toBe(DEFAULT_WINDOW_WIDTH);
    expect(tooSmall.height).toBe(DEFAULT_WINDOW_HEIGHT);
    expect(tooSmall.isMaximized).toBe(true);
    expect(tooSmall.x).toBe(100);
    expect(tooSmall.y).toBe(100);

    const nonNumeric = resolveWindowState({ width: 'wide', height: null }, workAreas);
    expect(nonNumeric.width).toBe(DEFAULT_WINDOW_WIDTH);
    expect(nonNumeric.height).toBe(DEFAULT_WINDOW_HEIGHT);
  });

  it('drops out-of-bounds or off-screen positions but keeps the stored size', () => {
    const rightOff = resolveWindowState(
      { x: 5000, y: 100, width: 1200, height: 760, isMaximized: false },
      workAreas,
    );
    expect(rightOff).toEqual({
      x: undefined,
      y: undefined,
      width: 1200,
      height: 760,
      isMaximized: false,
    });

    const negativeOff = resolveWindowState(
      { x: -2000, y: -2000, width: 1200, height: 760, isMaximized: false },
      workAreas,
    );
    expect(negativeOff.x).toBeUndefined();
    expect(negativeOff.y).toBeUndefined();

    const barelyVisible = resolveWindowState(
      { x: 1900, y: 100, width: 1200, height: 760, isMaximized: false },
      workAreas,
    );
    expect(barelyVisible.x).toBeUndefined();
    expect(barelyVisible.y).toBeUndefined();
  });

  it('accepts positions on any display work area', () => {
    const twoScreens = [
      { x: 0, y: 0, width: 1920, height: 1040 },
      { x: 1920, y: 0, width: 1920, height: 1040 },
    ];
    const onSecondScreen = resolveWindowState(
      { x: 2100, y: 60, width: 1200, height: 760, isMaximized: false },
      twoScreens,
    );
    expect(onSecondScreen.x).toBe(2100);
    expect(onSecondScreen.y).toBe(60);
  });

  it('drops positions when no work area information is available', () => {
    const state = resolveWindowState(
      { x: 100, y: 100, width: 1200, height: 760, isMaximized: false },
      [],
    );
    expect(state.x).toBeUndefined();
    expect(state.y).toBeUndefined();
    expect(state.width).toBe(1200);
  });
});

describe('window state capture guard', () => {
  it('captures a visible, non-minimized window', () => {
    expect(
      shouldCaptureWindowState({ isDestroyed: false, isMinimized: false, isVisible: true }),
    ).toBe(true);
  });

  it('skips minimized, hidden-to-tray and destroyed windows', () => {
    expect(
      shouldCaptureWindowState({ isDestroyed: false, isMinimized: true, isVisible: true }),
    ).toBe(false);
    expect(
      shouldCaptureWindowState({ isDestroyed: false, isMinimized: false, isVisible: false }),
    ).toBe(false);
    expect(
      shouldCaptureWindowState({ isDestroyed: true, isMinimized: false, isVisible: true }),
    ).toBe(false);
  });
});
