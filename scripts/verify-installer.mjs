import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const releaseDir = join(repoRoot, 'apps', 'desktop', 'release');
const STAY_ALIVE_MS = 10_000;
const STEP_TIMEOUT_MS = 120_000;

if (process.platform !== 'win32') {
  console.error('[verify-installer] This script only supports Windows NSIS installers.');
  process.exit(1);
}

function runAndWait(file, args, options = {}) {
  return new Promise((resolveRun) => {
    let stdout = '';
    let stderr = '';
    let settled = false;
    const child = spawn(file, args, {
      ...options,
      env: options.env ?? process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout?.on('data', (chunk) => {
      stdout += String(chunk);
    });
    child.stderr?.on('data', (chunk) => {
      stderr += String(chunk);
    });
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolveRun(result);
    };
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      } catch {
        // best effort
      }
      resolveRun({ exitCode: null, timedOut: true, stdout, stderr });
    }, STEP_TIMEOUT_MS);
    child.on('error', (error) => finish({ exitCode: null, error, stdout, stderr }));
    child.on('exit', (code) => finish({ exitCode: code, timedOut: false, stdout, stderr }));
  });
}

function findInstaller() {
  if (!existsSync(releaseDir)) return undefined;
  return readdirSync(releaseDir)
    .filter((name) => /^Linnmusic Setup .*\.exe$/i.test(name))
    .map((name) => join(releaseDir, name))
    .find((path) => existsSync(path));
}

const installer = findInstaller();
if (!installer) {
  console.error(
    '[verify-installer] NSIS installer not found under apps/desktop/release. Run "pnpm package:release" first.',
  );
  process.exit(1);
}

const installDir = join(tmpdir(), `linnmusic-install-verify-${Date.now()}-${process.pid}`);
let installed = false;
let appPid = null;

try {
  console.log(`[verify-installer] installer: ${installer}`);
  console.log(`[verify-installer] install dir: ${installDir}`);

  const install = await runAndWait(installer, ['/S', `/D=${installDir}`], { cwd: releaseDir });
  console.log(
    `[verify-installer] installer exit code: ${install.exitCode ?? 'none'}${install.timedOut ? ' (timed out)' : ''}`,
  );
  if (install.error) throw new Error(`installer spawn error: ${install.error.message}`);
  if (install.timedOut) {
    throw new Error('installer timed out (possible UAC/admin prompt; aborting without input)');
  }
  if (install.exitCode !== 0) {
    throw new Error(
      `installer exited with code ${install.exitCode}\nstdout:\n${install.stdout}\nstderr:\n${install.stderr}`,
    );
  }

  const mainExe = join(installDir, 'Linnmusic.exe');
  if (!existsSync(mainExe)) {
    throw new Error(`expected main exe not found after silent install: ${mainExe}`);
  }
  installed = true;
  console.log(`[verify-installer] main exe exists: ${mainExe}`);

  const appEnv = { ...process.env };
  delete appEnv.ELECTRON_RUN_AS_NODE;
  let appStdout = '';
  let appStderr = '';
  const app = spawn(mainExe, [], {
    env: appEnv,
    cwd: installDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  appPid = app.pid ?? null;
  app.stdout?.on('data', (chunk) => {
    appStdout += String(chunk);
  });
  app.stderr?.on('data', (chunk) => {
    appStderr += String(chunk);
  });

  const alive = await new Promise((resolveAlive) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolveAlive(value);
    };
    const timer = setTimeout(() => finish({ alive: true }), STAY_ALIVE_MS);
    app.once('exit', (code) => {
      clearTimeout(timer);
      finish({ alive: false, exitCode: code });
    });
    app.once('error', (error) => {
      clearTimeout(timer);
      finish({ alive: false, error });
    });
  });

  if (!alive.alive) {
    throw new Error(
      `app exited before ${STAY_ALIVE_MS / 1000}s (exit code ${alive.exitCode ?? 'unknown'})${alive.error ? `: ${alive.error.message}` : ''}\nstdout:\n${appStdout}\nstderr:\n${appStderr}`,
    );
  }
  console.log(`[verify-installer] app stayed alive for ${STAY_ALIVE_MS / 1000}s (pid ${appPid})`);

  if (appPid !== null) {
    try {
      execFileSync('taskkill', ['/PID', String(appPid), '/T', '/F'], { stdio: 'ignore' });
    } catch {
      app.kill();
    }
    await new Promise((resolveExit) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolveExit();
      };
      app.once('exit', finish);
      setTimeout(finish, 3000);
    });
  }
  appPid = null;
  console.log('[verify-installer] app process terminated');

  const uninstallerName = readdirSync(installDir).find((name) => /^Uninstall .*\.exe$/i.test(name));
  if (!uninstallerName) {
    throw new Error(
      `uninstaller not found in ${installDir}; files: ${readdirSync(installDir).join(', ')}`,
    );
  }
  const uninstaller = join(installDir, uninstallerName);
  const uninstall = await runAndWait(uninstaller, ['/S'], { cwd: installDir });
  console.log(
    `[verify-installer] uninstaller exit code: ${uninstall.exitCode ?? 'none'}${uninstall.timedOut ? ' (timed out)' : ''}`,
  );
  if (uninstall.error) throw new Error(`uninstaller spawn error: ${uninstall.error.message}`);
  if (uninstall.timedOut) throw new Error('uninstaller timed out');
  if (uninstall.exitCode !== 0) {
    throw new Error(
      `uninstaller exited with code ${uninstall.exitCode}\nstdout:\n${uninstall.stdout}\nstderr:\n${uninstall.stderr}`,
    );
  }

  const deadline = Date.now() + 30_000;
  while (existsSync(mainExe) && Date.now() < deadline) {
    await new Promise((resolveWait) => setTimeout(resolveWait, 200));
  }
  if (existsSync(mainExe)) {
    throw new Error(`main exe still exists after silent uninstall: ${mainExe}`);
  }
  installed = false;
  console.log('[verify-installer] main exe removed after uninstall');
  console.log('[verify-installer] PASSED');
} catch (error) {
  console.error(
    `[verify-installer] FAILED: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
} finally {
  if (appPid !== null) {
    try {
      execFileSync('taskkill', ['/PID', String(appPid), '/T', '/F'], { stdio: 'ignore' });
    } catch {
      // best effort
    }
  }
  if (installed && existsSync(installDir)) {
    try {
      const uninstallerName = readdirSync(installDir).find((name) =>
        /^Uninstall .*\.exe$/i.test(name),
      );
      if (uninstallerName) {
        await runAndWait(join(installDir, uninstallerName), ['/S'], { cwd: installDir });
        const cleanupDeadline = Date.now() + 15_000;
        while (existsSync(installDir) && Date.now() < cleanupDeadline) {
          await new Promise((resolveWait) => setTimeout(resolveWait, 200));
        }
      }
    } catch {
      // best effort
    }
  }
  try {
    rmSync(installDir, { recursive: true, force: true });
    console.log(`[verify-installer] temp install dir cleaned: ${installDir}`);
  } catch (error) {
    console.error(
      `[verify-installer] could not clean ${installDir}: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  }
}
