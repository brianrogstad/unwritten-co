// GitHub Pages is static: a request for /about has no file, so it answers 404 even though the
// client router owns that URL. Pages serves /<name> from <name>.html with HTTP 200, so write one
// copy of the built index.html per client route, carrying that page's own head. Any other address is
// answered with 404.html, which is the site itself, so a mistyped one lands on the company and the
// router takes it home. Run after `ng build`.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function clientRoutes(routesSource) {
  return [...routesSource.matchAll(/path:\s*'([^']+)'/g)]
    .map((m) => m[1])
    .filter((p) => p !== '**' && !p.includes(':') && !p.includes('/'));
}

const ORIGIN = 'https://theunwrittencompany.com';

// What a search result or a pasted link says about each page. The words are the page's own.
export const HEADS = {
  about: {
    title: 'About | Unwritten Co.',
    description:
      'An independent product studio. We design, build, and run our own digital products, and we keep them running long after they ship.',
  },
  privacy: {
    title: 'Privacy | Unwritten Co.',
    description:
      'What this site collects with Google Analytics, which other companies your browser contacts, and how to opt out.',
  },
};

export function pageShell(html, route, head) {
  const put = (page, pattern, value) => {
    if (!pattern.test(page))
      throw new Error(`index.html has no ${pattern} to rewrite for /${route}`);
    return page.replace(pattern, (_, open, close) => `${open}${value}${close}`);
  };
  const address = `${ORIGIN}/${route}`;
  let page = put(html, /(<title>)[^<]*(<\/title>)/, head.title);
  page = put(page, /(<link rel="canonical" href=")[^"]*(")/, address);
  page = put(page, /(<meta property="og:url" content=")[^"]*(")/, address);
  for (const tag of ['property="og:title"', 'name="twitter:title"']) {
    page = put(page, new RegExp(`(<meta ${tag} content=")[^"]*(")`), head.title);
  }
  for (const tag of [
    'name="description"',
    'property="og:description"',
    'name="twitter:description"',
  ]) {
    page = put(page, new RegExp(`(<meta ${tag} content=")[^"]*(")`), head.description);
  }
  return page;
}

export function writeRouteShells(distDir, routesSource) {
  const index = join(distDir, 'index.html');
  const written = [];
  for (const route of clientRoutes(routesSource)) {
    if (!HEADS[route]) throw new Error(`/${route} has no title and description of its own`);
    writeFileSync(
      join(distDir, `${route}.html`),
      pageShell(readFileSync(index, 'utf8'), route, HEADS[route]),
    );
    written.push(`${route}.html`);
  }
  copyFileSync(index, join(distDir, '404.html'));
  return [...written, '404.html'];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const routes = readFileSync(new URL('../src/app/app.routes.ts', import.meta.url), 'utf8');
  const dist = process.argv[2] ?? 'dist/unwritten-co/browser';
  console.log(`route shells: ${writeRouteShells(dist, routes).join(', ')}`);
}
