import { describe, expect, it } from 'vitest';
import { planSecondInstanceActivation } from '../../apps/desktop/src/main/second-instance';

describe('second-instance window activation plan', () => {
  const visibleWindow = {
    exists: true,
    isDestroyed: false,
    isMinimized: false,
    isVisible: true,
  };

  it('focuses an existing visible window', () => {
    expect(planSecondInstanceActivation(visibleWindow)).toEqual(['focus']);
  });

  it('shows and focuses a window hidden to the tray', () => {
    expect(planSecondInstanceActivation({ ...visibleWindow, isVisible: false })).toEqual([
      'show',
      'focus',
    ]);
  });

  it('restores, shows and focuses a minimized window', () => {
    expect(planSecondInstanceActivation({ ...visibleWindow, isMinimized: true })).toEqual([
      'restore',
      'show',
      'focus',
    ]);
  });

  it('restores and shows a minimized window even when it is not visible', () => {
    expect(
      planSecondInstanceActivation({ ...visibleWindow, isMinimized: true, isVisible: false }),
    ).toEqual(['restore', 'show', 'focus']);
  });

  it('safely does nothing when no main window exists', () => {
    expect(
      planSecondInstanceActivation({
        exists: false,
        isDestroyed: false,
        isMinimized: false,
        isVisible: false,
      }),
    ).toEqual([]);
  });

  it('safely does nothing when the main window was destroyed', () => {
    expect(planSecondInstanceActivation({ ...visibleWindow, isDestroyed: true })).toEqual([]);
  });
});
