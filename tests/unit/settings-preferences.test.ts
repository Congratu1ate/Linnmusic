import { describe, expect, it } from 'vitest';
import {
  normalizeSearchPlatforms,
  togglePlatformPreference,
} from '../../apps/desktop/src/renderer/src/services/settings-preferences';

describe('settings preference helpers', () => {
  it('trims, drops empty values and dedupes search platforms preserving order', () => {
    expect(normalizeSearchPlatforms([' spotify ', '', 'kugou', 'spotify', '  '])).toEqual([
      'spotify',
      'kugou',
    ]);
  });

  it('toggles a platform id on and off without mutating the input', () => {
    const current = ['spotify'];
    expect(togglePlatformPreference(current, 'kugou')).toEqual(['spotify', 'kugou']);
    expect(togglePlatformPreference(current, ' spotify ')).toEqual([]);
    expect(togglePlatformPreference(current, '')).toEqual(['spotify']);
    expect(current).toEqual(['spotify']);
  });
});
