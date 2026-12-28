import { test } from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';

// Components take color and spacing from src/styles/_tokens.scss
// (unwritten-ops projects/unwritten-co/specs/design-spec.md).
const root = new URL('..', import.meta.url);
const files = globSync('src/app/**/*.scss', { cwd: root });

// Not spacing: the gap between the menu icon's two bars, and a rule laid over a 1px border.
const GEOMETRY = [
  'src/app/components/navbar/navbar.component.scss: gap: 5px;',
  'src/app/components/features/features.component.scss: top: -1px;',
];

const offending = (pattern) =>
  files.flatMap((file) =>
    readFileSync(new URL(file, root), 'utf8')
      .split('\n')
      .filter((line) => pattern.test(line))
      .map((line) => `${file}: ${line.trim()}`),
  );

test('no component writes its own color', () => {
  assert.ok(files.length >= 7);
  assert.deepEqual(offending(/#[0-9a-f]{3,8}\b|(rgb|hsl)a?\(\s*[\d.]/i), []);
});

test('no component writes its own spacing in pixels', () => {
  const spacing = /^\s*(margin|padding|gap|row-gap|column-gap|top|right|bottom|left)[\w-]*:.*\d+px/;
  assert.deepEqual(
    offending(spacing).filter((hit) => !GEOMETRY.includes(hit)),
    [],
  );
});

// The whole tree, templates and TypeScript too (code-quality-spec): tokens are the one home of hex.
test('no file under src but the token file writes a hex color', () => {
  const all = globSync('src/**/*.{ts,html,scss}', { cwd: root });
  const hits = all
    .filter((file) => file !== 'src/styles/_tokens.scss')
    .filter((file) =>
      /(?<!&)#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b/i.test(
        readFileSync(new URL(file, root), 'utf8'),
      ),
    );
  assert.deepEqual(hits, []);
});
