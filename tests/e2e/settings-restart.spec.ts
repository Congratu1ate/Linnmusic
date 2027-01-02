import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { _electron as electron, expect, test, type ElectronApplication } from '@playwright/test';

const require = createRequire(import.meta.url);
const desktopRoot = resolve(import.meta.dirname, '../../apps/desktop');
const electronExecutable = require(require.resolve('electron', { paths: [desktopRoot] })) as string;

function buildLaunchEnv(userDataRoot: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && key !== 'ELECTRON_RUN_AS_NODE') {
      env[key] = value;
    }
  }
  // Isolate Electron's appData/userData directory so the test never touches
  // the developer's real settings or SQLite database.
  if (process.platform === 'win32') {
    env.APPDATA = userDataRoot;
  } else {
    env.XDG_CONFIG_HOME = userDataRoot;
    env.HOME = userDataRoot;
  }
  return env;
}

function launch(env: Record<string, string>, userDataRoot: string): Promise<ElectronApplication> {
  return electron.launch({
    executablePath: electronExecutable,
    args: [desktopRoot, `--user-data-dir=${userDataRoot}`],
    env,
  });
}

function findSettingsFile(root: string): string | null {
  if (!existsSync(root)) return null;
  for (const relativePath of readdirSync(root, { recursive: true })) {
    const path = join(root, String(relativePath));
    if (path.endsWith('linnmusic-settings.json') && existsSync(path)) {
      return path;
    }
  }
  return null;
}

function readSettingsJson(path: string | null): Record<string, unknown> | null {
  if (!path) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function listElectronPids(): number[] {
  if (process.platform !== 'win32') return [];
  try {
    const output = execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        "Get-CimInstance Win32_Process | Where-Object { $_.Name -like 'electron*' } | ForEach-Object { $_.ProcessId }",
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return output
      .split(/\r?\n/)
      .map((line) => Number(line.trim()))
      .filter((value) => Number.isInteger(value) && value > 0);
  } catch {
    return [];
  }
}

function killProcessTree(pid: number): void {
  try {
    execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], {
      stdio: ['ignore', 'ignore', 'ignore'],
    });
  } catch {
    // Process may already be gone.
  }
}

test('restores persisted settings after a full Electron restart', async () => {
  test.setTimeout(90_000);

  const tempRoot = mkdtempSync(join(tmpdir(), 'linnmusic-e2e-settings-'));
  const baselineElectronPids = listElectronPids();
  const env = buildLaunchEnv(tempRoot);
  let app: ElectronApplication | null = null;

  try {
    // First launch with isolated appData/userData.
    app = await launch(env, tempRoot);
    let window = await app.firstWindow();
    await window.waitForLoadState('domcontentloaded');
    await expect(window).toHaveTitle(/Linnmusic/);
    await window.getByTestId('nav-settings').click();
    await expect(window.getByTestId('page-settings')).toBeVisible();

    // Fresh isolated profile starts from default dark theme.
    await expect(window.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Without a current track, J/L seek shortcuts must not trigger or prevent default.
    const noTrackSeek = await window.evaluate(() => {
      const results: Record<string, boolean> = {};
      for (const key of ['j', 'l']) {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        document.body.dispatchEvent(event);
        results[key] = event.defaultPrevented;
      }
      return results;
    });
    expect(noTrackSeek).toEqual({ j: false, l: false });

    // Change two persisted preferences through the real settings page IPC.
    await window.getByTestId('settings-theme-light').click();
    await expect(window.locator('html')).toHaveAttribute('data-theme', 'light');
    await window.getByTestId('settings-minimize-to-tray').click();
    await expect(window.getByTestId('settings-minimize-to-tray')).toContainText('ON');
    // Development builds skip the OS login item change (log only), but the
    // preference itself must still persist through the real settings IPC.
    await window.getByTestId('settings-launch-at-login').click();
    await expect(window.getByTestId('settings-launch-at-login')).toContainText('ON');

    // Change player volume through the real slider input; the debounced saver
    // must persist the latest value via the existing settings IPC.
    const volumeSlider = window.getByTestId('player-volume');
    await volumeSlider.evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '37';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect
      .poll(() => volumeSlider.evaluate((element) => (element as HTMLInputElement).value))
      .toBe('37');

    // Toggle mute; the debounced saver persists it via the settings IPC.
    const muteButton = window.getByTestId('player-mute');
    await expect(muteButton).toHaveAttribute('aria-pressed', 'false');
    await muteButton.click();
    await expect(muteButton).toHaveAttribute('aria-pressed', 'true');

    // Cycle playback speed (1x -> next preset 1.25x); debounced save persists it.
    const rateButton = window.getByTestId('player-rate');
    await expect(rateButton).toHaveAttribute('data-rate', '1');
    await rateButton.click();
    await expect(rateButton).toHaveAttribute('data-rate', '1.25');

    // Sleep timer button cycles off -> 15 -> 30 -> 60 -> off without waiting.
    const sleepButton = window.getByTestId('player-sleep-timer');
    await expect(sleepButton).toHaveAttribute('data-sleep-minutes', '0');
    await expect(sleepButton).toHaveAttribute('aria-label', '睡眠定时器：关闭');
    for (const minutes of ['15', '30', '60', '0']) {
      await sleepButton.click();
      await expect(sleepButton).toHaveAttribute('data-sleep-minutes', minutes);
    }

    // The settings file must be written inside the isolated userData root.
    await expect.poll(() => findSettingsFile(tempRoot), { timeout: 10_000 }).not.toBeNull();
    const settingsFile = findSettingsFile(tempRoot);
    expect(settingsFile).not.toBeNull();
    expect(settingsFile?.startsWith(tempRoot)).toBe(true);
    await expect
      .poll(() => readSettingsJson(settingsFile)?.theme, { timeout: 10_000 })
      .toBe('light');
    await expect
      .poll(() => readSettingsJson(settingsFile)?.minimizeToTray, { timeout: 10_000 })
      .toBe(true);
    await expect
      .poll(() => readSettingsJson(settingsFile)?.launchAtLogin, { timeout: 10_000 })
      .toBe(true);
    await expect
      .poll(() => readSettingsJson(settingsFile)?.defaultVolume, { timeout: 10_000 })
      .toBe(0.37);
    await expect.poll(() => readSettingsJson(settingsFile)?.muted, { timeout: 10_000 }).toBe(true);
    await expect
      .poll(() => readSettingsJson(settingsFile)?.playbackRate, { timeout: 10_000 })
      .toBe(1.25);

    await app.close();
    app = null;

    // Relaunch with the exact same userData root: settings must be restored.
    app = await launch(env, tempRoot);
    window = await app.firstWindow();
    await window.waitForLoadState('domcontentloaded');
    await expect(window).toHaveTitle(/Linnmusic/);
    await expect(window.locator('html')).toHaveAttribute('data-theme', 'light');
    await window.getByTestId('nav-settings').click();
    await expect(window.getByTestId('settings-minimize-to-tray')).toContainText('ON');
    await expect(window.getByTestId('settings-launch-at-login')).toContainText('ON');
    await expect(window.getByTestId('settings-theme-light')).toHaveClass(/accent-primary/);
    await expect
      .poll(() =>
        window
          .getByTestId('player-volume')
          .evaluate((element) => (element as HTMLInputElement).value),
      )
      .toBe('37');
    await expect(window.getByTestId('player-mute')).toHaveAttribute('aria-pressed', 'true');
    await expect(window.getByTestId('player-rate')).toHaveAttribute('data-rate', '1.25');

    await app.close();
    app = null;
  } finally {
    if (app) {
      try {
        await app.close();
      } catch {
        // The app may already be closed.
      }
    }
    for (const pid of listElectronPids().filter((id) => !baselineElectronPids.includes(id))) {
      killProcessTree(pid);
    }
    for (let attempt = 0; attempt < 20; attempt += 1) {
      try {
        rmSync(tempRoot, { recursive: true, force: true });
        break;
      } catch {
        await new Promise((resolveDelay) => setTimeout(resolveDelay, 250));
      }
    }
  }

  expect(existsSync(tempRoot)).toBe(false);
  const residual = listElectronPids().filter((id) => !baselineElectronPids.includes(id));
  expect(residual).toEqual([]);
});
