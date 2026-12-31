import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const releaseDir = join(repoRoot, 'apps', 'desktop', 'release');
const STAY_ALIVE_MS = 10_000;

if (process.platform !== 'win32') {
  console.error('[verify-portable] This script only supports Windows portable artifacts.');
  process.exit(1);
}

function findPortable() {
  if (!existsSync(releaseDir)) return undefined;
  return readdirSync(releaseDir)
    .filter((name) => /^Linnmusic .*\.exe$/i.test(name) && !/^Linnmusic Setup /i.test(name))
    .map((name) => join(releaseDir, name))
    .find((path) => existsSync(path));
}

function listLinnmusicPids() {
  try {
    const output = execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        "Get-CimInstance Win32_Process | Where-Object { $_.Name -like 'Linnmusic*' } | ForEach-Object { $_.ProcessId }",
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

function delay(ms) {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, ms));
}

function killTree(pid) {
  try {
    execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return 0;
  } catch (error) {
    return typeof error?.status === 'number' ? error.status : 'error';
  }
}

const portable = findPortable();
if (!portable) {
  console.error(
    '[verify-portable] Portable executable not found under apps/desktop/release. Run "pnpm package:release" first.',
  );
  process.exit(1);
}

const baselinePids = listLinnmusicPids();
console.log(`[verify-portable] portable: ${portable}`);
console.log(
  `[verify-portable] baseline Linnmusic processes: ${baselinePids.length > 0 ? baselinePids.join(', ') : 'none'}`,
);

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

let stdout = '';
let stderr = '';
let childExitCode = null;
let childError = null;
const child = spawn(portable, [], {
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
});
child.stdout?.on('data', (chunk) => {
  stdout += String(chunk);
});
child.stderr?.on('data', (chunk) => {
  stderr += String(chunk);
});
child.once('exit', (code) => {
  childExitCode = code;
});
child.once('error', (error) => {
  childError = error;
});

await delay(STAY_ALIVE_MS);

const newPids = listLinnmusicPids().filter((pid) => !baselinePids.includes(pid));
console.log(
  `[verify-portable] Linnmusic processes after ${STAY_ALIVE_MS / 1000}s: ${newPids.length > 0 ? newPids.join(', ') : 'none'}`,
);

if (childError) {
  console.error(`[verify-portable] FAILED at launch: ${childError.message}`);
  if (childExitCode !== null)
    console.error(`[verify-portable] launcher exit code: ${childExitCode}`);
  process.exitCode = 1;
} else if (newPids.length === 0) {
  console.error(
    `[verify-portable] FAILED at liveness check: no Linnmusic process after ${STAY_ALIVE_MS / 1000}s (launcher exit code ${childExitCode ?? 'unknown'}).`,
  );
  process.exitCode = 1;
} else {
  console.log(
    `[verify-portable] app process tree alive for ${STAY_ALIVE_MS / 1000}s (pids: ${newPids.join(', ')})`,
  );

  let killFailed = false;
  for (const pid of newPids) {
    const code = killTree(pid);
    console.log(`[verify-portable] taskkill pid ${pid} exit code: ${code}`);
    if (code !== 0 && listLinnmusicPids().includes(pid)) {
      killFailed = true;
    }
  }

  const deadline = Date.now() + 10_000;
  let residual = listLinnmusicPids().filter((pid) => !baselinePids.includes(pid));
  while (residual.length > 0 && Date.now() < deadline) {
    await delay(250);
    residual = listLinnmusicPids().filter((pid) => !baselinePids.includes(pid));
  }
  console.log(
    `[verify-portable] remaining Linnmusic processes after cleanup: ${residual.length > 0 ? residual.join(', ') : 'none'}`,
  );
  if (residual.length > 0 || killFailed) {
    console.error('[verify-portable] FAILED at cleanup: residual Linnmusic processes remain.');
    process.exitCode = 1;
  } else {
    console.log('[verify-portable] PASSED');
    process.exitCode = 0;
  }
}

if (stdout.trim()) {
  console.log(`--- stdout ---\n${stdout.trim()}`);
}
if (stderr.trim()) {
  console.error(`--- stderr ---\n${stderr.trim()}`);
}
