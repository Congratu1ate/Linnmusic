import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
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

function spawnSecondInstance(env: Record<string, string>, userDataRoot: string): ChildProcess {
  return spawn(electronExecutable, [desktopRoot, `--user-data-dir=${userDataRoot}`], {
    env,
    stdio: 'ignore',
    windowsHide: false,
  });
}

function waitForExit(
  child: ChildProcess,
  timeoutMs: number,
): Promise<{ code: number | null; timedOut: boolean }> {
  return new Promise((resolveExit) => {
    let settled = false;
    const finish = (code: number | null, timedOut: boolean): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolveExit({ code, timedOut });
    };
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // Process may already be gone.
      }
      finish(null, true);
    }, timeoutMs);
    child.once('exit', (code) => finish(code, false));
    child.once('error', () => finish(null, false));
  });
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

test('second instance exits and brings a hidden or minimized main window back', async () => {
  test.setTimeout(120_000);

  const tempRoot = mkdtempSync(join(tmpdir(), 'linnmusic-e2e-single-instance-'));
  const baselineElectronPids = listElectronPids();
  const env = buildLaunchEnv(tempRoot);
  let app: ElectronApplication | null = null;
  let secondInstance: ChildProcess | null = null;

  try {
    app = await launch(env, tempRoot);
    const window = await app.firstWindow();
    await window.waitForLoadState('domcontentloaded');
    await expect(window).toHaveTitle(/Linnmusic/);

    // Hidden state (same as "hidden to tray"): the main window is not visible.
    await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0];
      if (!win) throw new Error('main window not found');
      win.hide();
    });
    await expect
      .poll(() =>
        app!.evaluate(
          ({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isVisible() ?? false,
        ),
      )
      .toBe(false);

    secondInstance = spawnSecondInstance(env, tempRoot);
    const hiddenCaseExit = await waitForExit(secondInstance, 15_000);
    secondInstance = null;
    expect(hiddenCaseExit.timedOut).toBe(false);
    expect(hiddenCaseExit.code).toBe(0);
    await expect
      .poll(
        () =>
          app!.evaluate(({ BrowserWindow }) => {
            const win = BrowserWindow.getAllWindows()[0];
            return win ? { visible: win.isVisible(), minimized: win.isMinimized() } : null;
          }),
        { timeout: 10_000 },
      )
      .toEqual({ visible: true, minimized: false });

    // Minimized state: the second instance must restore the main window.
    await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0];
      if (!win) throw new Error('main window not found');
      win.minimize();
    });
    await expect
      .poll(() =>
        app!.evaluate(
          ({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isMinimized() ?? false,
        ),
      )
      .toBe(true);

    secondInstance = spawnSecondInstance(env, tempRoot);
    const minimizedCaseExit = await waitForExit(secondInstance, 15_000);
    secondInstance = null;
    expect(minimizedCaseExit.timedOut).toBe(false);
    expect(minimizedCaseExit.code).toBe(0);
    await expect
      .poll(
        () =>
          app!.evaluate(({ BrowserWindow }) => {
            const win = BrowserWindow.getAllWindows()[0];
            return win ? { visible: win.isVisible(), minimized: win.isMinimized() } : null;
          }),
        { timeout: 10_000 },
      )
      .toEqual({ visible: true, minimized: false });

    await app.close();
    app = null;
  } finally {
    if (secondInstance) {
      try {
        secondInstance.kill();
      } catch {
        // Process may already be gone.
      }
    }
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
