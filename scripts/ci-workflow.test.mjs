import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Guards the CI test gate (unwritten-ops projects/unwritten-co/specs/test-infrastructure-spec.md):
// pull requests run the unit suite, every push to master runs it before the build,
// and a red suite never deploys.
const workflow = (name) => new URL(`../.github/workflows/${name}`, import.meta.url);
const read = (name) => readFileSync(workflow(name), 'utf8');

test('ci.yml runs the unit suite with coverage and the script guards on PRs and when called', () => {
  assert.ok(existsSync(workflow('ci.yml')), 'ci.yml must exist');
  const ci = read('ci.yml');
  assert.match(ci, /^on:\n  pull_request:\n    branches: \[master\]\n  workflow_call:$/m);
  const install = ci.indexOf('npm ci');
  const unit = ci.indexOf('npm run test:coverage -- --watch=false');
  const guards = ci.indexOf('npm run test:scripts');
  assert.ok(install > -1 && unit > install && guards > install, 'install, then both suites');
  assert.ok(!ci.includes('continue-on-error'), 'a failing suite must fail the job');
});

test('deploy.yml calls ci.yml and builds only after it passes', () => {
  const deploy = read('deploy.yml');
  assert.match(deploy, /^  test:\n    uses: \.\/\.github\/workflows\/ci\.yml$/m);
  assert.match(deploy, /^  build:\n    needs: test$/m);
  assert.match(deploy, /^  deploy:\n    needs: build$/m);
});

test('every CI job runs Node 24, whose npm 11 matches the npm that writes the lockfile', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(pkg.packageManager, /^npm@11\./);
  for (const name of ['ci.yml', 'deploy.yml']) {
    const versions = [...read(name).matchAll(/node-version: (\S+)/g)].map((m) => m[1]);
    assert.ok(versions.length > 0, `${name} sets up Node`);
    // npm 10 (Node 22) rejects this lockfile at npm ci ("Missing: chokidar@6.0.1").
    for (const v of versions) assert.equal(v, '24', `${name} node-version ${v}`);
  }
});
