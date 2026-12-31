import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveAppIconPath } from '../../apps/desktop/src/main/app-icon';

const appPath = resolve('/repo/apps/desktop');
const resourcesPath = resolve('/repo/resources');
const devIcon = resolve(appPath, 'build', 'icon.png');
const packagedIcon = resolve(resourcesPath, 'icon.png');

describe('app icon path resolution', () => {
  it('prefers build/icon.png in development and resources/icon.png when packaged', () => {
    const fileExists = (path: string): boolean => path === devIcon || path === packagedIcon;
    expect(resolveAppIconPath({ isPackaged: false, resourcesPath, appPath, fileExists })).toBe(
      devIcon,
    );
    expect(resolveAppIconPath({ isPackaged: true, resourcesPath, appPath, fileExists })).toBe(
      packagedIcon,
    );
  });

  it('falls back to the other candidate when the preferred icon is missing', () => {
    expect(
      resolveAppIconPath({
        isPackaged: false,
        resourcesPath,
        appPath,
        fileExists: (path) => path === packagedIcon,
      }),
    ).toBe(packagedIcon);
    expect(
      resolveAppIconPath({
        isPackaged: true,
        resourcesPath,
        appPath,
        fileExists: (path) => path === devIcon,
      }),
    ).toBe(devIcon);
  });

  it('returns undefined safely when no icon exists or the lookup throws', () => {
    expect(
      resolveAppIconPath({ isPackaged: false, resourcesPath, appPath, fileExists: () => false }),
    ).toBeUndefined();
    expect(
      resolveAppIconPath({
        isPackaged: true,
        resourcesPath,
        appPath,
        fileExists: () => {
          throw new Error('icon lookup failed');
        },
      }),
    ).toBeUndefined();
  });
});
