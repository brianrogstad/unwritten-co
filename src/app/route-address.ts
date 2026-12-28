import { DOCUMENT, EnvironmentProviders, inject, provideAppInitializer } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import heads from './route-heads.json';

const ORIGIN = 'https://theunwrittencompany.com';

/**
 * Keeps the canonical link, og:url and the page's title and description tags naming the page on
 * screen. index.html and the route shells carry them for the first load; an in-app navigation loads
 * no new head.
 */
export function provideRouteAddress(): EnvironmentProviders {
  return provideAppInitializer(() => {
    const doc = inject(DOCUMENT);
    const meta = inject(Meta);
    inject(Router).events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) {
        return;
      }
      const path = event.urlAfterRedirects.replace(/[?#].*$/, '');
      const address = ORIGIN + path;
      let canonical = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = doc.createElement('link');
        canonical.rel = 'canonical';
        doc.head.appendChild(canonical);
      }
      canonical.setAttribute('href', address);
      meta.updateTag({ property: 'og:url', content: address });
      const head = (heads as Record<string, { title: string; description: string }>)[path.slice(1)];
      if (!head) {
        return;
      }
      meta.updateTag({ property: 'og:title', content: head.title });
      meta.updateTag({ name: 'twitter:title', content: head.title });
      meta.updateTag({ name: 'description', content: head.description });
      meta.updateTag({ property: 'og:description', content: head.description });
      meta.updateTag({ name: 'twitter:description', content: head.description });
    });
  });
}
