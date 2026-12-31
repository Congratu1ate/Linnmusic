import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { _electron as electron, expect, test } from '@playwright/test';

const require = createRequire(import.meta.url);
const desktopRoot = resolve(import.meta.dirname, '../../apps/desktop');
const electronExecutable = require(require.resolve('electron', { paths: [desktopRoot] })) as string;

test('launches Electron desktop shell with secure IPC and design system', async () => {
  const launchEnv: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && key !== 'ELECTRON_RUN_AS_NODE') {
      launchEnv[key] = value;
    }
  }

  const app = await electron.launch({
    executablePath: electronExecutable,
    args: [desktopRoot],
    env: launchEnv,
  });

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  try {
    const window = await app.firstWindow();
    window.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    window.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await window.waitForLoadState('domcontentloaded');
    await expect(window).toHaveTitle(/Linnmusic/);

    // Verify sandboxed renderer isolation & Preload narrow bridge
    const bridgeAudit = await window.evaluate(() => {
      return {
        hasLinnmusicBridge: typeof window.linnmusic === 'object' && window.linnmusic !== null,
        hasNodeRequire: typeof (window as unknown as { require?: unknown }).require !== 'undefined',
        hasNodeProcess: typeof (window as unknown as { process?: unknown }).process !== 'undefined',
      };
    });

    expect(bridgeAudit.hasLinnmusicBridge).toBe(true);
    expect(bridgeAudit.hasNodeRequire).toBe(false);
    expect(bridgeAudit.hasNodeProcess).toBe(false);

    // Verify the global-shortcut subscription bridge: it returns a working
    // unsubscribe function and a Main-pushed action reaches the player store.
    const shortcutSubscription = await window.evaluate(() => {
      const api = window.linnmusic;
      if (!api) return { available: false, unsubscribed: false };
      const unsubscribe = api.player.onGlobalShortcut(() => {});
      const unsubscribed = typeof unsubscribe === 'function';
      if (unsubscribed) unsubscribe();
      return { available: true, unsubscribed };
    });
    expect(shortcutSubscription).toEqual({ available: true, unsubscribed: true });

    await app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.webContents.send('player:globalShortcut', {
        action: 'play-pause',
      });
    });
    await expect(window.getByTestId('global-player-bar')).toContainText('队列为空');

    // In-app shortcuts handle Space/ArrowLeft/ArrowRight outside editable fields
    // and prevent the browser default (the player store actions run).
    const shortcutPrevented = await window.evaluate(() => {
      const results: Record<string, boolean> = {};
      for (const key of [' ', 'ArrowLeft', 'ArrowRight']) {
        const event = new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
        });
        document.body.dispatchEvent(event);
        results[key] = event.defaultPrevented;
      }
      return results;
    });
    expect(shortcutPrevented).toEqual({
      ' ': true,
      ArrowLeft: true,
      ArrowRight: true,
    });

    // The lyrics area is visible and truthfully reports unavailability;
    // no lyric lines are fabricated or fetched from any lyrics provider.
    const lyricsPanel = window.getByTestId('lyrics-now-playing');
    await expect(lyricsPanel).toBeVisible();
    await expect(lyricsPanel).toContainText(/歌词|Lyrics/);
    await expect(lyricsPanel).toContainText(
      /暂无播放中的曲目，歌词不可用。|No track is playing; lyrics are unavailable\./,
    );

    // Verify Discover page loads platform capabilities from Main IPC
    await expect(window.getByTestId('page-discover')).toBeVisible();
    await expect(window.getByTestId('page-discover')).toContainText('Spotify');

    // Verify Search page runs the aggregated engine (local library only; no mock external data)
    await window.getByTestId('nav-search').click();
    await expect(window.getByTestId('page-search')).toBeVisible();
    await expect(window.getByTestId('search-platform-status')).toContainText(/本地音乐|Local/);
    await expect(window.getByTestId('search-platform-status')).toContainText(
      /未接通|Not connected/,
    );
    // Typing a space inside the search input must not be intercepted by shortcuts.
    const searchInput = window.getByTestId('search-input');
    await searchInput.fill('Test');
    await searchInput.press('Space');
    await expect(searchInput).toHaveValue('Test ');
    await searchInput.fill('Test Song');
    await window.getByTestId('search-submit').click();
    await expect(window.getByTestId('search-results')).toBeVisible();

    // Verify Settings page security baseline diagnostics & theme switching
    await window.getByTestId('nav-settings').click();
    await expect(window.getByTestId('security-diagnostics')).toContainText('contextIsolation=true');
    await expect(window.getByTestId('security-diagnostics')).toContainText('nodeIntegration=false');
    await expect(window.getByTestId('security-diagnostics')).toContainText('sandbox=true');

    // Verify the About section renders the real versions provided by Main IPC.
    const realVersions = await app.evaluate(({ app }) => ({
      appVersion: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
    }));
    const about = window.getByTestId('about-section');
    await expect(about).toBeVisible();
    await expect(window.getByTestId('about-version-app')).toContainText(realVersions.appVersion);
    await expect(window.getByTestId('about-version-electron')).toContainText(realVersions.electron);
    await expect(window.getByTestId('about-version-chrome')).toContainText(realVersions.chrome);
    await expect(window.getByTestId('about-version-node')).toContainText(realVersions.node);

    await window.getByTestId('settings-theme-light').click();
    await expect(window.locator('html')).toHaveAttribute('data-theme', 'light');
    await window.getByTestId('settings-theme-dark').click();
    await expect(window.locator('html')).toHaveAttribute('data-theme', 'dark');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  } finally {
    await app.close();
  }
});
