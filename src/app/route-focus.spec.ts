import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { provideRouteFocus } from './route-focus';

class NoopIntersectionObserver {
  observe(): void {
    /* jsdom stub */
  }
  unobserve(): void {
    /* jsdom stub */
  }
  disconnect(): void {
    /* jsdom stub */
  }
  takeRecords(): [] {
    return [];
  }
}

describe('route focus', () => {
  let router: Router;
  let host: HTMLElement;

  async function settle(): Promise<void> {
    await new Promise((r) => setTimeout(r, 150));
  }

  beforeAll(() => {
    if (!('IntersectionObserver' in globalThis)) {
      (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver =
        NoopIntersectionObserver;
    }
  });

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideRouteFocus()],
    });
    const fixture = TestBed.createComponent(App);
    host = fixture.nativeElement as HTMLElement;
    document.body.appendChild(host);
    router = TestBed.inject(Router);
    router.initialNavigation();
    await settle();
  });

  afterEach(() => {
    host.remove();
    (document.activeElement as HTMLElement | null)?.blur();
  });

  it('leaves focus alone on the initial load', () => {
    expect(document.activeElement).toBe(document.body);
  });

  it('moves focus to the destination H1 after forward navigation and after Back', async () => {
    await router.navigateByUrl('/about');
    await settle();
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent?.trim()).toBe('Unwritten Co.');

    (document.activeElement as HTMLElement).blur();
    // Real history.back(): the router sees a popstate for the previous URL.
    TestBed.inject(Location).back();
    await settle();
    expect(router.url).toBe('/');
    expect(document.activeElement?.tagName).toBe('H1');
    expect(host.contains(document.activeElement)).toBe(true);
  });

  it('does not move focus on fragment-only changes', async () => {
    await router.navigateByUrl('/#features');
    await settle();
    expect(document.activeElement).toBe(document.body);
  });
});
