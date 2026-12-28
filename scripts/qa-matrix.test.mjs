import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The matrix in e2e/README.md is the written one; playwright.config.ts is the one that runs.
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('the written browser matrix and the Playwright projects are the same list', () => {
  const written = [...read('../e2e/README.md').matchAll(/^\| `([\w-]+)` +\| ([^|]+?) +\|/gm)].map(
    ([, name, device]) => `${name}: ${device}`,
  );
  const run = [
    ...read('../playwright.config.ts').matchAll(
      /name: '([\w-]+)', use: \{ \.\.\.devices\['([^']+)'\]/g,
    ),
  ].map(([, name, device]) => `${name}: ${device}`);

  assert.ok(run.length >= 4, 'Chromium, Firefox, WebKit and a mobile viewport');
  assert.deepEqual(written, run);
});
