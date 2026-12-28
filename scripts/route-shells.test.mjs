import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clientRoutes, pageShell, writeRouteShells, HEADS } from './route-shells.mjs';

const routes = readFileSync(new URL('../src/app/app.routes.ts', import.meta.url), 'utf8');

test('the real route table yields /about and /privacy and skips the root and wildcard', () => {
  assert.deepEqual(clientRoutes(routes), ['about', 'privacy']);
});

const index = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');

function built() {
  const dist = mkdtempSync(join(tmpdir(), 'shells-'));
  writeFileSync(join(dist, 'index.html'), index);
  assert.deepEqual(writeRouteShells(dist, routes), ['about.html', 'privacy.html', '404.html']);
  return (name) => readFileSync(join(dist, name), 'utf8');
}

test('/about is served under its own title, description and address', () => {
  const about = built()('about.html');
  assert.match(about, /<title>About \| Unwritten Co\.<\/title>/);
  assert.match(about, /<link rel="canonical" href="https:\/\/theunwrittencompany\.com\/about">/);
  assert.match(
    about,
    /<meta property="og:url" content="https:\/\/theunwrittencompany\.com\/about">/,
  );
  for (const tag of ['property="og:title"', 'name="twitter:title"']) {
    assert.match(about, new RegExp(`<meta ${tag} content="About \\| Unwritten Co\\.">`));
  }
  for (const tag of [
    'name="description"',
    'property="og:description"',
    'name="twitter:description"',
  ]) {
    assert.match(about, new RegExp(`<meta ${tag} content="An independent product studio\\.`));
  }
});

test('/privacy is served under its own title and address', () => {
  const privacy = built()('privacy.html');
  assert.match(privacy, /<title>Privacy \| Unwritten Co\.<\/title>/);
  assert.match(
    privacy,
    /<link rel="canonical" href="https:\/\/theunwrittencompany\.com\/privacy">/,
  );
});

test('the home head the app restores is the one index.html ships', () => {
  assert.equal(
    pageShell(index, '', HEADS['']),
    index.replace(/<title>[^<]*<\/title>/, `<title>${HEADS[''].title}</title>`),
  );
  assert.ok(index.includes(`<title>${HEADS[''].title}</title>`));
});

test('an address that is no page is answered with the site itself', () => {
  assert.equal(built()('404.html'), index);
});

test('deploy workflow writes the shells after the build and before the upload', () => {
  const wf = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  const build = wf.indexOf('npx ng build');
  const shells = wf.indexOf('node scripts/route-shells.mjs');
  assert.ok(build > -1 && shells > build);
  assert.ok(shells < wf.indexOf('upload-pages-artifact'));
});
