import { DOCUMENT, EnvironmentProviders, inject, provideAppInitializer } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';

const ORIGIN = 'https://theunwrittencompany.com';

/**
 * Keeps the canonical link and og:url naming the page on screen. index.html and the route shells
 * carry them for the first load; an in-app navigation loads no new head.
 */
export function provideRouteAddress(): EnvironmentProviders {
  return provideAppInitializer(() => {
    const doc = inject(DOCUMENT);
    const meta = inject(Meta);
    inject(Router).events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) {
        return;
      }
      const address = ORIGIN + event.urlAfterRedirects.split(/[?#]/)[0];
      let canonical = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = doc.createElement('link');
        canonical.rel = 'canonical';
        doc.head.appendChild(canonical);
      }
      canonical.setAttribute('href', address);
      meta.updateTag({ property: 'og:url', content: address });
    });
  });
}
