import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const frontendPort = process.env.FRONTEND_PORT ?? '4203';
const frontendPortNumber = Number(frontendPort);
if (!/^\d+$/.test(frontendPort) || frontendPortNumber < 1 || frontendPortNumber > 65535) {
  throw new Error(`FRONTEND_PORT must be an integer from 1 to 65535; received "${frontendPort}"`);
}

const frontendCli = path.join(repoRoot, 'frontend', 'node_modules', '@angular', 'cli', 'bin', 'ng.js');
const services = [
  {
    name: 'backend',
    command: 'npm',
    cwd: path.join(repoRoot, 'backend'),
    args: ['run', 'start:dev'],
    env: {
      APPSETTING_PORT: '3201',
      APPSETTING_ENABLE_CORS: 'true',
      APPSETTING_CORS_ORIGINS: `http://localhost:${frontendPort}`,
    },
  },
  {
    name: 'frontend',
    command: process.execPath,
    cwd: path.join(repoRoot, 'frontend'),
    args: [frontendCli, 'serve', '--port', frontendPort],
    env: {},
  },
];

const children = [];
let stopping = false;

function stop(signal = 'SIGTERM') {
  if (stopping) return;
  stopping = true;

  for (const child of children) {
    if (!child.pid) continue;
    try {
      if (process.platform === 'win32') {
        child.kill(signal);
      } else {
        process.kill(-child.pid, signal);
      }
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  }

  const forceStop = setTimeout(() => {
    for (const child of children) {
      if (!child.pid) continue;
      try {
        if (process.platform === 'win32') {
          child.kill('SIGKILL');
        } else {
          process.kill(-child.pid, 'SIGKILL');
        }
      } catch (error) {
        if (error.code !== 'ESRCH') throw error;
      }
    }
  }, 5000);
  forceStop.unref();
}

for (const service of services) {
  const child = spawn(service.command, service.args, {
    cwd: service.cwd,
    env: { ...process.env, ...service.env },
    stdio: 'inherit',
    detached: process.platform !== 'win32',
  });
  children.push(child);

  child.on('error', (error) => {
    console.error(`[${service.name}] failed to start: ${error.message}`);
    process.exitCode = 1;
    stop();
  });

  child.on('exit', (code, signal) => {
    if (stopping) return;
    console.error(`[${service.name}] exited (${signal ?? code ?? 'unknown'}); stopping the other service`);
    process.exitCode = code ?? 1;
    stop();
  });
}

process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
