import {
  EnvironmentProviders,
  Injector,
  afterNextRender,
  inject,
  provideAppInitializer,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';

function pathOf(url: string): string {
  return url.split('#')[0].split('?')[0];
}

/** Moves focus to the destination page's H1 (else main) once a completed route change has rendered. */
export function focusRouteTarget(doc: Document): void {
  const target =
    doc.querySelector<HTMLElement>('main h1') ?? doc.querySelector<HTMLElement>('main');
  if (!target) {
    return;
  }
  if (!target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1');
  }
  target.focus({ preventScroll: true });
}

/**
 * Route-transition focus contract: forward and back/forward navigation focus the page-owned H1 or
 * main after render. The initial load and fragment-only or query-only changes keep their own focus.
 */
export function provideRouteFocus(): EnvironmentProviders {
  return provideAppInitializer(() => {
    const router = inject(Router);
    const injector = inject(Injector);
    let previousPath: string | null = null;
    router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) {
        return;
      }
      const path = pathOf(event.urlAfterRedirects);
      const isInitial = previousPath === null;
      const samePath = path === previousPath;
      previousPath = path;
      if (isInitial || samePath) {
        return;
      }
      afterNextRender(() => focusRouteTarget(document), { injector });
    });
  });
}
