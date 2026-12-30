import { spawn, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STAY_ALIVE_MS = 10_000;

const packagedPaths = {
  win32: [resolve(repoRoot, 'apps/desktop/release/win-unpacked/Linnmusic.exe')],
  linux: [resolve(repoRoot, 'apps/desktop/release/linux-unpacked/linnmusic')],
  darwin: [resolve(repoRoot, 'apps/desktop/release/mac/Linnmusic.app/Contents/MacOS/Linnmusic')],
};
const exe = (packagedPaths[process.platform] ?? []).find((candidate) => existsSync(candidate));
if (!exe) {
  console.error('[verify-packaged] Packaged app not found. Run "pnpm package:dir" first.');
  process.exit(1);
}

// Electron exits silently with code 0 when ELECTRON_RUN_AS_NODE is inherited
// (common in IDE terminals / harness environments). The packaged artifact
// itself is fine; verify it with the variable stripped from the child env.
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

let stdout = '';
let stderr = '';
const child = spawn(exe, [], { env, stdio: ['ignore', 'pipe', 'pipe'] });
child.stdout?.on('data', (chunk) => {
  stdout += String(chunk);
});
child.stderr?.on('data', (chunk) => {
  stderr += String(chunk);
});

const outcome = await new Promise((resolveOutcome) => {
  let settled = false;
  const settle = (value) => {
    if (!settled) {
      settled = true;
      resolveOutcome(value);
    }
  };
  const timer = setTimeout(() => settle({ alive: true, exitCode: null }), STAY_ALIVE_MS);
  child.on('exit', (code) => {
    clearTimeout(timer);
    settle({ alive: false, exitCode: code });
  });
  child.on('error', (error) => {
    clearTimeout(timer);
    settle({ alive: false, exitCode: null, error });
  });
});

if (outcome.alive) {
  console.log(
    `[verify-packaged] Packaged app stayed alive for ${STAY_ALIVE_MS / 1000}s (pid ${child.pid}).`,
  );
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {
      child.kill();
    }
  } else {
    child.kill('SIGKILL');
  }
  process.exitCode = 0;
} else {
  console.error(
    `[verify-packaged] Packaged app exited before ${STAY_ALIVE_MS / 1000}s (exit code ${outcome.exitCode ?? 'unknown'}).`,
  );
  if (outcome.error) {
    console.error(outcome.error.message);
  }
  process.exitCode = 1;
}
if (stdout.trim()) {
  console.log(`--- stdout ---\n${stdout.trim()}`);
}
if (stderr.trim()) {
  console.error(`--- stderr ---\n${stderr.trim()}`);
}
