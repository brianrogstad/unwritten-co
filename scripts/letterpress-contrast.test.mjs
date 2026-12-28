import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WCAG AA (4.5:1) guard for the Letterpress text tokens axe flagged: gold section kickers, the
// email link, the footer tagline and the footer copyright. Reads the real token and footer files.
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const tokens = read('../src/styles/_tokens.scss');
const footer = read('../src/app/components/footer/footer.component.scss');

function token(name) {
  const m = tokens.match(new RegExp(`--${name}:\\s*([^;]+);`));
  assert.ok(m, `missing token --${name}`);
  return m[1].trim();
}

function parse(value, backdrop) {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16));
  const m = value.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/);
  assert.ok(m, `unsupported colour ${value}`);
  const a = Number(m[4]);
  return [1, 2, 3].map((i, k) => Math.round(a * Number(m[i]) + (1 - a) * backdrop[k]));
}

function luminance(rgb) {
  const [R, G, B] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function ratio(fgName, bgName) {
  const bg = parse(token(bgName), [255, 255, 255]);
  const fg = parse(token(fgName), bg);
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

for (const bg of ['color-parchment', 'color-vellum', 'color-linen']) {
  test(`gold text token on ${bg} is at least 4.5:1`, () => {
    assert.ok(ratio('color-brass-text', bg) >= 4.5);
  });
}

test('muted footer text on ink is at least 4.5:1', () => {
  assert.ok(ratio('color-ink-muted-text', 'color-ink') >= 4.5);
});

test('footer tagline and copyright use the muted text token, not iron or 28% linen', () => {
  assert.doesNotMatch(footer, /__tagline\s*{[^}]*var\(--color-iron\)/);
  assert.doesNotMatch(footer, /0\.28/);
  assert.match(footer, /__tagline\s*{[^}]*var\(--color-ink-muted-text\)/);
  assert.match(footer, /__copy\s*{[^}]*var\(--color-ink-muted-text\)/);
});

test('the line above the home statement uses the muted text that reads on ink', () => {
  const philosophy = read('../src/app/components/philosophy/philosophy.component.scss');
  assert.match(philosophy, /__contrast\s*{[^}]*var\(--color-ink-muted-text\)/);
});
