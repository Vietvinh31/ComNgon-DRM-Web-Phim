import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
const checks = [
  ['TypeScript backend', ['node_modules/typescript/bin/tsc', '--noEmit']],
  [
    'TypeScript User',
    ['node_modules/typescript/bin/tsc', '--noEmit', '-p', 'apps/user-web/tsconfig.json'],
  ],
  [
    'TypeScript Admin',
    ['node_modules/typescript/bin/tsc', '--noEmit', '-p', 'apps/admin-web/tsconfig.json'],
  ],
  ['ESLint', ['node_modules/eslint/bin/eslint.js', 'apps', 'packages', 'scripts', 'tests']],
  ['Jest', ['node_modules/jest/bin/jest.js', '--runInBand']],
];
for (const [name, args] of checks) {
  console.log(name);
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', windowsHide: true });
  if (r.status !== 0) process.exit(r.status || 1);
}
if (process.argv.includes('--build')) {
  const backend = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc'], {
    stdio: 'inherit',
    windowsHide: true,
  });
  if (backend.status) process.exit(backend.status);
  for (const app of ['user-web', 'admin-web']) {
    console.log('Production build ' + app);
    const r = spawnSync(
      process.execPath,
      [resolve('node_modules/next/dist/bin/next'), 'build', '--webpack'],
      { cwd: resolve('apps', app), stdio: 'inherit', windowsHide: true },
    );
    if (r.status !== 0) process.exit(r.status || 1);
  }
}
