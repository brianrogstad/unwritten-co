// GitHub Pages is static: a request for /about has no file, so it answers 404 even though the
// client router owns that URL. Pages serves /<name> from <name>.html with HTTP 200, so write one
// copy of the built index.html per client route. Run after `ng build`.
import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function clientRoutes(routesSource) {
  return [...routesSource.matchAll(/path:\s*'([^']+)'/g)]
    .map((m) => m[1])
    .filter((p) => p !== '**' && !p.includes(':') && !p.includes('/'));
}

export function writeRouteShells(distDir, routesSource) {
  const written = [];
  for (const route of clientRoutes(routesSource)) {
    copyFileSync(join(distDir, 'index.html'), join(distDir, `${route}.html`));
    written.push(`${route}.html`);
  }
  return written;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const routes = readFileSync(new URL('../src/app/app.routes.ts', import.meta.url), 'utf8');
  const dist = process.argv[2] ?? 'dist/unwritten-co/browser';
  console.log(`route shells: ${writeRouteShells(dist, routes).join(', ')}`);
}
