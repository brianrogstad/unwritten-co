import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { provideRouteAddress } from './route-address';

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

const HOME = 'https://theunwrittencompany.com/';
const ABOUT = 'https://theunwrittencompany.com/about';

describe('route address', () => {
  let router: Router;
  let host: HTMLElement;
  let seeded: Element[];

  const settle = () => new Promise((r) => setTimeout(r, 150));
  const canonicals = () =>
    Array.from(document.head.querySelectorAll('link[rel="canonical"]'), (el) =>
      el.getAttribute('href'),
    );
  const ogUrls = () =>
    Array.from(document.head.querySelectorAll('meta[property="og:url"]'), (el) =>
      el.getAttribute('content'),
    );

  function expectAddress(address: string): void {
    expect(canonicals()).toEqual([address]);
    expect(ogUrls()).toEqual([address]);
  }

  const content = (selector: string) =>
    Array.from(document.head.querySelectorAll(selector), (el) => el.getAttribute('content'));

  function expectHead(title: string, description: RegExp): void {
    for (const tag of ['property="og:title"', 'name="twitter:title"']) {
      expect(content(`meta[${tag}]`), tag).toEqual([title]);
    }
    for (const tag of [
      'name="description"',
      'property="og:description"',
      'name="twitter:description"',
    ]) {
      expect(content(`meta[${tag}]`), tag).toEqual([expect.stringMatching(description)]);
    }
  }

  beforeAll(() => {
    if (!('IntersectionObserver' in globalThis)) {
      (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver =
        NoopIntersectionObserver;
    }
  });

  beforeEach(() => {
    // What index.html ships.
    const template = document.createElement('template');
    template.innerHTML = `<link rel="canonical" href="${HOME}"><meta property="og:url" content="${HOME}">`;
    seeded = Array.from(template.content.children);
    document.head.append(...seeded);

    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideRouteAddress()],
    });
    host = TestBed.createComponent(App).nativeElement as HTMLElement;
    document.body.appendChild(host);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    host.remove();
    seeded.forEach((el) => el.remove());
    TestBed.inject(Location).go('/');
  });

  it('names /about on direct entry', async () => {
    await router.navigateByUrl('/about');
    await settle();
    expectAddress(ABOUT);
  });

  it('follows a navigation, Back and Forward with one of each tag', async () => {
    router.initialNavigation();
    await settle();
    expectAddress(HOME);

    await router.navigateByUrl('/about');
    await settle();
    expectAddress(ABOUT);

    TestBed.inject(Location).back();
    await settle();
    expectAddress(HOME);

    TestBed.inject(Location).forward();
    await settle();
    expectAddress(ABOUT);
  });

  it('leaves the query and fragment out, and names home for an unknown address', async () => {
    await router.navigateByUrl('/about?ref=x#top');
    await settle();
    expectAddress(ABOUT);

    await router.navigateByUrl('/no-such-page');
    await settle();
    expectAddress(HOME);
  });

  it('writes the tags when the head has none', async () => {
    seeded.forEach((el) => el.remove());
    await router.navigateByUrl('/about');
    await settle();
    expectAddress(ABOUT);
    seeded = Array.from(
      document.head.querySelectorAll('link[rel="canonical"], meta[property="og:url"]'),
    );
  });

  it('gives each route its own title and description, and gives home its own back', async () => {
    const home = /^Unwritten Co\. is a small studio/;
    router.initialNavigation();
    await settle();
    expectHead('Unwritten Co. | Digital products, assisted by AI.', home);

    await router.navigateByUrl('/about');
    await settle();
    expectHead('About | Unwritten Co.', /^An independent product studio\./);

    await router.navigateByUrl('/privacy');
    await settle();
    expectHead('Privacy | Unwritten Co.', /^What this site collects/);

    await router.navigateByUrl('/');
    await settle();
    expectHead('Unwritten Co. | Digital products, assisted by AI.', home);
    document.head
      .querySelectorAll('meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]')
      .forEach((el) => el.remove());
  });
});
