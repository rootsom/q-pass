import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const files = [
  ...readdirSync('js')
    .filter((file) => file.endsWith('.js'))
    .map((file) => join('js', file)),
  'entropy-worker.js'
];

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], {
    stdio: 'inherit'
  });

  if (result.status !== 0) {
    console.error(`Syntax check failed: ${file}`);
    process.exit(result.status ?? 1);
  }
}

console.log(`Syntax check passed: ${files.length} JavaScript files.`);
