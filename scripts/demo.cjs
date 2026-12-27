const { spawnSync } = require('node:child_process');
const path = require('node:path');
const cli = path.resolve(require.resolve('expo/package.json'), '../bin/cli');
const run = spawnSync(process.execPath, [cli, 'export', '--platform', 'web'], {
  stdio: 'inherit',
  env: { ...process.env, EXPO_PUBLIC_DEMO: '1', EXPO_NO_BUNDLE_SPLITTING: '1' },
});
if (run.status !== 0) process.exit(run.status || 1);
require('./portable.cjs');
