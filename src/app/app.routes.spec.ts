import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

// jsdom has no IntersectionObserver; the features and philosophy sections use it for reveals.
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

describe('app routes', () => {
  let harness: RouterTestingHarness;
  let router: Router;

  beforeAll(() => {
    if (!('IntersectionObserver' in globalThis)) {
      (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver =
        NoopIntersectionObserver;
    }
  });

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes)],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  function page(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  function expectHomeSections(el: HTMLElement): void {
    const navbar = el.querySelector('nav[aria-label="Main navigation"]');
    expect(navbar).not.toBeNull();
    expect(navbar?.querySelector('[data-testid="nav-about"]')?.getAttribute('href')).toBe('/about');

    const hero = el.querySelector('section[aria-label="Hero"]');
    expect(hero).not.toBeNull();
    expect(el.querySelector('[data-testid="hero-headline"]')?.textContent?.trim()).toBeTruthy();

    const features = el.querySelector('section[aria-labelledby="features-heading"]');
    expect(features).not.toBeNull();
    expect(features?.querySelectorAll('article').length).toBe(3);

    const philosophy = el.querySelector('section[aria-labelledby="philosophy-heading"]');
    expect(philosophy).not.toBeNull();
    expect(
      el.querySelector('[data-testid="philosophy-statement"]')?.textContent?.trim(),
    ).toBeTruthy();

    const footer = el.querySelector('footer[role="contentinfo"]');
    expect(footer).not.toBeNull();
    expect(el.querySelector('[data-testid="footer-copy"]')?.textContent?.trim()).toBeTruthy();
  }

  it('/ renders the home page sections', async () => {
    await harness.navigateByUrl('/');
    expect(router.url).toBe('/');
    expectHomeSections(page());
  });

  it('/about renders the company-identity content', async () => {
    await harness.navigateByUrl('/about');
    expect(router.url).toBe('/about');
    const el = page();
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Unwritten Co.');
    const headings = Array.from(el.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(headings).toEqual([
      'The name',
      'What we make',
      'From idea to release',
      'Tools and judgment',
      'After launch',
      'Working with us',
    ]);
    expect(el.querySelector('footer[role="contentinfo"]')).not.toBeNull();
    expect(el.querySelector('section[aria-label="Hero"]')).toBeNull();
  });

  it('/privacy renders the privacy notice, and the footer links to it', async () => {
    await harness.navigateByUrl('/privacy');
    expect(router.url).toBe('/privacy');
    const el = page();
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Privacy');
    expect(el.querySelector('footer a[href="/privacy"]')?.textContent?.trim()).toBe('Privacy');
  });

  it('an unknown path redirects to / and renders home', async () => {
    await harness.navigateByUrl('/no-such-page/deeper');
    expect(router.url).toBe('/');
    expectHomeSections(page());
  });
});
