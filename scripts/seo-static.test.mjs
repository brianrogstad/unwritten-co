import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const html = read('../src/index.html');
const ORIGIN = 'https://theunwrittencompany.com';

test('homepage has a self-referential HTTPS apex canonical', () => {
  assert.match(html, new RegExp(`<link rel="canonical" href="${ORIGIN}/">`));
});

test('homepage has Open Graph and Twitter metadata, asking for no picture it lacks', () => {
  for (const prop of ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:url']) {
    assert.match(html, new RegExp(`<meta property="${prop}" content="[^"]+">`), prop);
  }
  assert.match(html, /<meta name="twitter:card" content="summary">/);
  assert.match(html, new RegExp(`<meta property="og:url" content="${ORIGIN}/">`));
});

test('homepage carries one valid Organization plus WebSite JSON-LD graph', () => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1);
  const data = JSON.parse(blocks[0][1]);
  assert.equal(data['@context'], 'https://schema.org');
  const types = data['@graph'].map((n) => n['@type']).sort();
  assert.deepEqual(types, ['Organization', 'WebSite']);
  const org = data['@graph'].find((n) => n['@type'] === 'Organization');
  assert.equal(org.name, 'Unwritten Co.');
  assert.equal(org.url, `${ORIGIN}/`);
  assert.ok(!('sameAs' in org) && !('telephone' in org) && !('address' in org));
});

test('robots.txt allows crawling and references the sitemap', () => {
  const robots = read('../public/robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.doesNotMatch(robots, /^Disallow:\s*\S/m);
  assert.match(robots, new RegExp(`^Sitemap: ${ORIGIN}/sitemap\\.xml$`, 'm'));
});

test('sitemap.xml lists the home, About and Privacy routes with lastmod', () => {
  const xml = read('../public/sitemap.xml');
  const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  assert.equal(urls.length, 3);
  const locs = urls.map((u) => u.match(/<loc>([^<]+)<\/loc>/)[1]);
  assert.deepEqual(locs, [`${ORIGIN}/`, `${ORIGIN}/about`, `${ORIGIN}/privacy`]);
  for (const u of urls) assert.match(u, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
});
