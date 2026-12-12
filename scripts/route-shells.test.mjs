import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clientRoutes, writeRouteShells } from './route-shells.mjs';

const routes = readFileSync(new URL('../src/app/app.routes.ts', import.meta.url), 'utf8');

test('the real route table yields /about and skips the root and wildcard', () => {
  assert.deepEqual(clientRoutes(routes), ['about']);
});

test('every client route gets its own 200-servable HTML file copied from index.html', () => {
  const dist = mkdtempSync(join(tmpdir(), 'shells-'));
  writeFileSync(join(dist, 'index.html'), '<!doctype html><app-root></app-root>');
  assert.deepEqual(writeRouteShells(dist, routes), ['about.html']);
  assert.equal(readFileSync(join(dist, 'about.html'), 'utf8'), '<!doctype html><app-root></app-root>');
  assert.ok(!existsSync(join(dist, '404.html')));
});

test('deploy workflow writes the shells after the build and before the upload', () => {
  const wf = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  const build = wf.indexOf('npx ng build');
  const shells = wf.indexOf('node scripts/route-shells.mjs');
  assert.ok(build > -1 && shells > build);
  assert.ok(shells < wf.indexOf('upload-pages-artifact'));
});
