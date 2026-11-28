import 'dotenv/config';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import net from 'node:net';
const children = [];
const root = process.cwd();
const available = (port) =>
  new Promise((r) => {
    const socket = net.connect(port, '127.0.0.1');
    socket.on('connect', () => {
      socket.destroy();
      r(true);
    });
    socket.on('error', () => r(false));
  });
function launch(args, cwd = root) {
  const child = spawn(process.execPath, args, { cwd, stdio: 'inherit', windowsHide: true });
  children.push(child);
  child.on('exit', (code) => {
    if (code) console.error('A service exited with code ' + code);
  });
  return child;
}
async function wait(port) {
  for (let n = 0; n < 90; n++) {
    if (await available(port)) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Port ${port} not ready`);
}
if (!existsSync('.env')) throw new Error('Run node scripts/setup.mjs first.');
if (!(await available(54329)) && process.env.DATABASE_URL?.includes(':54329')) {
  if (process.platform === 'win32' && /[^\x00-\x7F]/.test(root)) {
    const { symlinkSync } = await import('node:fs');
    const base = join(process.env.LOCALAPPDATA, 'ComNgon');
    mkdirSync(base, { recursive: true });
    const link = join(base, 'workspace');
    if (!existsSync(link)) symlinkSync(root, link, 'junction');
    launch(
      ['--preserve-symlinks', '--preserve-symlinks-main', join(link, 'scripts/postgres.mjs')],
      link,
    );
  } else launch(['scripts/postgres.mjs']);
  await wait(54329);
}
const migration = spawnSync(
  process.execPath,
  [
    'node_modules/prisma/build/index.js',
    'migrate',
    'deploy',
    '--schema',
    'packages/database/schema.prisma',
  ],
  { stdio: 'inherit', windowsHide: true },
);
if (migration.status !== 0)
  throw new Error('Database migration failed. See README; no schema reset is performed.');
if (!(await available(4000))) launch(['node_modules/tsx/dist/cli.mjs', 'apps/api/src/main.ts']);
if (!(await available(4001)))
  launch(['node_modules/tsx/dist/cli.mjs', 'apps/video-worker/src/main.ts']);
for (const [app, port] of [
  ['user-web', 3000],
  ['admin-web', 3001],
]) {
  if (!(await available(port)))
    launch(
      [resolve('node_modules/next/dist/bin/next'), 'dev', '--webpack', '-p', String(port)],
      join(root, 'apps', app),
    );
}
await wait(4000);
await wait(4001);
await wait(3000);
await wait(3001);
console.log(
  '\nComNgon ready\nUser: http://localhost:3000\nAdmin: http://localhost:3001\nAPI: http://localhost:4000/api/docs\nCredentials: .runtime/DEMO_ACCESS.md\nCtrl+C stops owned processes.',
);
writeFileSync('.runtime/dev-pids.json', JSON.stringify(children.map((c) => c.pid)));
function stop() {
  for (const child of children) {
    if (child.exitCode !== null) continue;
    if (process.platform === 'win32')
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
        windowsHide: true,
        stdio: 'ignore',
      });
    else child.kill('SIGTERM');
  }
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
