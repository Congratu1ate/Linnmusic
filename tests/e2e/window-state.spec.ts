import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { _electron as electron, expect, test, type ElectronApplication } from '@playwright/test';

const require = createRequire(import.meta.url);
const desktopRoot = resolve(import.meta.dirname, '../../apps/desktop');
const electronExecutable = require(require.resolve('electron', { paths: [desktopRoot] })) as string;

interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PersistedWindowState extends WindowBounds {
  isMaximized: boolean;
}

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

function findWindowStateFile(root: string): string | null {
  if (!existsSync(root)) return null;
  for (const relativePath of readdirSync(root, { recursive: true })) {
    const path = join(root, String(relativePath));
    if (path.endsWith('linnmusic-window-state.json') && existsSync(path)) {
      return path;
    }
  }
  return null;
}

function readWindowState(path: string | null): PersistedWindowState | null {
  if (!path) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as PersistedWindowState;
  } catch {
    return null;
  }
}

function expectBoundsClose(actual: WindowBounds, expected: WindowBounds): void {
  expect(Math.abs(actual.x - expected.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(actual.y - expected.y)).toBeLessThanOrEqual(2);
  // Windows recalculates the restore frame of a maximized window by a few
  // pixels; the persisted normal bounds in the JSON file are asserted exactly.
  expect(Math.abs(actual.width - expected.width)).toBeLessThanOrEqual(5);
  expect(Math.abs(actual.height - expected.height)).toBeLessThanOrEqual(5);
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

test('restores persisted window bounds and maximized state after a restart', async () => {
  test.setTimeout(120_000);

  const tempRoot = mkdtempSync(join(tmpdir(), 'linnmusic-e2e-window-state-'));
  const baselineElectronPids = listElectronPids();
  const env = buildLaunchEnv(tempRoot);
  let app: ElectronApplication | null = null;

  try {
    app = await launch(env, tempRoot);
    const window = await app.firstWindow();
    await window.waitForLoadState('domcontentloaded');
    await expect(window).toHaveTitle(/Linnmusic/);

    // Move/resize to a valid on-screen normal state derived from the display work area.
    const targetBounds = await app.evaluate(({ BrowserWindow, screen }) => {
      const win = BrowserWindow.getAllWindows()[0];
      if (!win) throw new Error('main window not found');
      const area = screen.getPrimaryDisplay().workArea;
      const width = Math.max(1024, Math.min(1100, area.width - 40));
      const height = Math.max(680, Math.min(720, area.height - 40));
      const x = area.x + Math.max(0, Math.min(60, area.width - width - 10));
      const y = area.y + Math.max(0, Math.min(40, area.height - height - 10));
      win.unmaximize();
      win.setBounds({ x, y, width, height });
      return win.getNormalBounds();
    });

    // Debounced save must land in the dedicated JSON file inside isolated userData.
    const stateFile = join(tempRoot, 'linnmusic-window-state.json');
    await expect.poll(() => findWindowStateFile(tempRoot), { timeout: 10_000 }).not.toBeNull();
    expect(findWindowStateFile(tempRoot)).toBe(stateFile);
    await expect
      .poll(() => readWindowState(findWindowStateFile(tempRoot)), { timeout: 10_000 })
      .toEqual({ ...targetBounds, isMaximized: false });

    // Maximizing must persist the flag without overwriting the normal bounds.
    await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0];
      if (!win) throw new Error('main window not found');
      win.maximize();
    });
    await expect
      .poll(() => readWindowState(findWindowStateFile(tempRoot))?.isMaximized, { timeout: 10_000 })
      .toBe(true);
    expect(readWindowState(findWindowStateFile(tempRoot))).toEqual({
      ...targetBounds,
      isMaximized: true,
    });

    await app.close();
    app = null;

    // Relaunch with the same userData: maximized state and normal bounds must be restored.
    app = await launch(env, tempRoot);
    const relaunchedWindow = await app.firstWindow();
    await relaunchedWindow.waitForLoadState('domcontentloaded');
    await expect(relaunchedWindow).toHaveTitle(/Linnmusic/);
    const restored = await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0];
      if (!win) throw new Error('main window not found');
      return { normalBounds: win.getNormalBounds(), isMaximized: win.isMaximized() };
    });
    expect(restored.isMaximized).toBe(true);
    expectBoundsClose(restored.normalBounds, targetBounds);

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
