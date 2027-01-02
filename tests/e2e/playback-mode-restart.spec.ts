import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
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

function writeTestWav(path: string, seconds = 60): void {
  const sampleRate = 8000;
  const samples = sampleRate * seconds;
  const data = Buffer.alloc(samples * 2);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  writeFileSync(path, Buffer.concat([header, data]));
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

test('restores persisted repeat/shuffle playback mode after a full Electron restart', async () => {
  test.setTimeout(120_000);

  const tempRoot = mkdtempSync(join(tmpdir(), 'linnmusic-e2e-playback-mode-'));
  const baselineElectronPids = listElectronPids();
  const env = buildLaunchEnv(tempRoot);
  let app: ElectronApplication | null = null;

  try {
    // First launch initializes the isolated userData/SQLite database.
    app = await launch(env, tempRoot);
    let window = await app.firstWindow();
    await window.waitForLoadState('domcontentloaded');
    await expect(window).toHaveTitle(/Linnmusic/);
    const userData = await app.evaluate(({ app }) => app.getPath('userData'));
    expect(userData.startsWith(tempRoot)).toBe(true);
    await app.close();
    app = null;

    // Seed one local track pointing at a temporary silent WAV so the queue
    // controls (shuffle/repeat) become enabled in the isolated profile.
    const musicDir = join(tempRoot, 'music');
    mkdirSync(musicDir, { recursive: true });
    const wavPath = join(musicDir, 'playback-mode.wav');
    writeTestWav(wavPath);
    const db = new DatabaseSync(join(tempRoot, 'linnmusic.db'));
    const now = new Date().toISOString();
    db.prepare(
      `INSERT OR REPLACE INTO local_tracks
       (id, file_path, title, artists_json, album, duration_ms, format, file_missing, added_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    ).run(
      'local:mode-test',
      wavPath,
      'Playback Mode Track',
      JSON.stringify(['Mode Artist']),
      'Mode Album',
      60000,
      'wav',
      now,
      now,
    );
    db.close();

    // Second launch: queue the local track so shuffle/repeat are enabled.
    app = await launch(env, tempRoot);
    window = await app.firstWindow();
    await window.waitForLoadState('domcontentloaded');
    await expect(window).toHaveTitle(/Linnmusic/);
    await window.getByTestId('nav-local').click();
    await window.getByTestId('page-local').waitFor({ state: 'visible' });
    const trackButton = window
      .locator('[data-testid="page-local"] button')
      .filter({ hasText: 'Playback Mode Track' })
      .first();
    await trackButton.waitFor({ state: 'visible', timeout: 10_000 });
    await trackButton.click();
    await expect(window.getByTestId('global-player-bar')).toContainText('Playback Mode Track');

    // Pause if playing, then verify J/L ±10s seek shortcuts and clamping 0..duration.
    const playButton = window
      .getByTestId('global-player-bar')
      .locator('button[aria-label="播放 / 暂停"], button[aria-label="Play / Pause"]')
      .first();
    const playIcon = await playButton.locator('svg path').first().getAttribute('d');
    if (playIcon?.startsWith('M6 5h4')) {
      await playButton.click();
    }
    await window.evaluate(() => {
      const active = document.activeElement;
      if (active instanceof HTMLElement) active.blur();
    });
    const seekSlider = window.getByTestId('player-seek');
    const seekPosition = async (): Promise<number> =>
      Number(await seekSlider.evaluate((el) => (el as HTMLInputElement).value));
    await window.keyboard.press('j');
    await expect.poll(seekPosition).toBe(0);
    await window.keyboard.press('l');
    await expect.poll(seekPosition).toBe(10000);
    for (let i = 0; i < 6; i += 1) {
      await window.keyboard.press('l');
    }
    await expect.poll(seekPosition).toBe(60000);
    await window.keyboard.press('j');
    await expect.poll(seekPosition).toBe(50000);

    const shuffleButton = window.getByTestId('player-shuffle');
    const repeatButton = window.getByTestId('player-repeat');
    await expect(shuffleButton).toBeEnabled();
    await expect(shuffleButton).toHaveAttribute('data-active', 'false');
    await expect(repeatButton).toHaveAttribute('data-repeat-mode', 'off');

    // Rapid toggles: shuffle false -> true -> false -> true, repeat off -> all.
    // The debounced saver must persist the final values via the settings IPC.
    await shuffleButton.click();
    await shuffleButton.click();
    await shuffleButton.click();
    await repeatButton.click();
    await expect(shuffleButton).toHaveAttribute('data-active', 'true');
    await expect(repeatButton).toHaveAttribute('data-repeat-mode', 'all');

    await expect.poll(() => findSettingsFile(tempRoot), { timeout: 10_000 }).not.toBeNull();
    const settingsFile = findSettingsFile(tempRoot);
    expect(settingsFile).not.toBeNull();
    expect(settingsFile?.startsWith(tempRoot)).toBe(true);
    await expect
      .poll(() => readSettingsJson(settingsFile)?.repeatMode, { timeout: 10_000 })
      .toBe('all');
    await expect
      .poll(() => readSettingsJson(settingsFile)?.shuffle, { timeout: 10_000 })
      .toBe(true);

    await app.close();
    app = null;

    // Relaunch with the exact same userData: playback mode must be restored.
    app = await launch(env, tempRoot);
    window = await app.firstWindow();
    await window.waitForLoadState('domcontentloaded');
    await expect(window).toHaveTitle(/Linnmusic/);
    await expect
      .poll(() => window.getByTestId('player-shuffle').getAttribute('data-active'))
      .toBe('true');
    await expect
      .poll(() => window.getByTestId('player-repeat').getAttribute('data-repeat-mode'))
      .toBe('all');
    expect(findSettingsFile(tempRoot)?.startsWith(tempRoot)).toBe(true);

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
