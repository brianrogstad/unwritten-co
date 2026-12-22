import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Guards the local harness (unwritten-ops projects/unwritten-co/specs/test-infrastructure-spec.md):
// `npm run test:scripts` runs every guard here, and every commit runs the unit suite first.
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const pkg = JSON.parse(read('../package.json'));

test('npm run test:scripts runs every scripts/*.test.mjs guard under node:test', () => {
  assert.equal(pkg.scripts['test:scripts'], 'node --test scripts/*.test.mjs');
});

test('the pre-commit hook runs npm test and stops on a failure, and npm install installs it', () => {
  const hook = read('../.githooks/pre-commit');
  assert.match(hook, /^set -e$/m);
  assert.match(hook, /^npm test\b/m);
  assert.match(pkg.scripts.prepare, /git config core\.hooksPath \.githooks/);
});
