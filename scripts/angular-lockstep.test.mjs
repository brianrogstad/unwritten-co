import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// @angular/* moves as one unit: a major with `ng update`, a patch or minor as the single
// grouped Dependabot PR (.github/dependabot.yml). This is what catches a piecemeal bump.
// Contract: unwritten-ops/projects/unwritten-co/specs/dependency-management-spec.md

// Released together under one version number. The CLI and builder have their own patch line.
const framework = [
  'common',
  'compiler',
  'compiler-cli',
  'core',
  'forms',
  'platform-browser',
  'router',
].map((name) => `@angular/${name}`);

const read = (file) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));

function piecemeal(manifest, lock) {
  const declared = { ...manifest.dependencies, ...manifest.devDependencies };
  const version = (name) => lock.packages[`node_modules/${name}`]?.version;
  const core = version('@angular/core');
  const problems = [];
  for (const name of Object.keys(declared).filter((n) => n.startsWith('@angular/'))) {
    if (framework.includes(name)) {
      if (declared[name] !== declared['@angular/core']) {
        problems.push(`${name} declares ${declared[name]}`);
      }
      if (version(name) !== core) problems.push(`${name} installs ${version(name)}`);
    } else if (version(name)?.split('.')[0] !== core.split('.')[0]) {
      problems.push(`${name} installs ${version(name)}`);
    }
  }
  return problems;
}

test('every @angular package is on the same release as @angular/core', () => {
  assert.deepEqual(piecemeal(read('package.json'), read('package-lock.json')), []);
});

test('a bump that moves one @angular package alone is reported', () => {
  const lock = read('package-lock.json');
  lock.packages['node_modules/@angular/router'].version = '0.0.1';
  lock.packages['node_modules/@angular/cli'].version = '0.0.1';
  assert.deepEqual(piecemeal(read('package.json'), lock), [
    '@angular/router installs 0.0.1',
    '@angular/cli installs 0.0.1',
  ]);
});
