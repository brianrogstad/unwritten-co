import { Component, PLATFORM_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NavbarComponent } from './navbar.component';

@Component({ template: '' })
class BlankPage {}

describe('NavbarComponent rendered', () => {
  let fixture: ComponentFixture<NavbarComponent>;
  let nav: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [NavbarComponent],
      // Any path resolves, so clicking a router link navigates instead of throwing.
      providers: [provideRouter([{ path: '**', component: BlankPage }])],
    });
    fixture = TestBed.createComponent(NavbarComponent);
    nav = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function hrefs(root: ParentNode): string[] {
    return Array.from(root.querySelectorAll('a')).map((a) => a.getAttribute('href') ?? '');
  }

  function burger(): HTMLButtonElement {
    return nav.querySelector<HTMLButtonElement>('button[aria-controls="mobile-nav"]')!;
  }

  async function clickBurger(): Promise<void> {
    burger().click();
    await fixture.whenStable();
  }

  it('renders Home (the logo) and About as its only desktop links', () => {
    expect(nav.querySelector('[data-testid="navbar-logo"]')?.getAttribute('href')).toBe('/');
    const about = nav.querySelector('[data-testid="nav-about"]');
    expect(about?.getAttribute('href')).toBe('/about');
    expect(about?.textContent?.trim()).toBe('About');
    expect(hrefs(nav)).toEqual(['/', '/about']);
  });

  it('opens the mobile menu from the burger and closes it from the burger or its About link', async () => {
    expect(burger().getAttribute('aria-expanded')).toBe('false');
    expect(nav.querySelector('#mobile-nav')).toBeNull();

    await clickBurger();
    expect(burger().getAttribute('aria-expanded')).toBe('true');
    const menu = nav.querySelector('#mobile-nav');
    expect(menu).not.toBeNull();
    expect(hrefs(menu!)).toEqual(['/about']);

    await clickBurger();
    expect(burger().getAttribute('aria-expanded')).toBe('false');
    expect(nav.querySelector('#mobile-nav')).toBeNull();

    await clickBurger();
    nav.querySelector<HTMLAnchorElement>('#mobile-nav a')!.click();
    await fixture.whenStable();
    expect(nav.querySelector('#mobile-nav')).toBeNull();
    expect(burger().getAttribute('aria-expanded')).toBe('false');
  });

  it('renders no Journal link to anasjournal.com, with the mobile menu closed or open', async () => {
    const expectNoJournalLink = (): void => {
      for (const link of Array.from(nav.querySelectorAll('a'))) {
        expect(link.getAttribute('href') ?? '').not.toMatch(/anasjournal\.com/i);
        expect(link.textContent ?? '').not.toMatch(/journal/i);
      }
    };
    expectNoJournalLink();
    await clickBurger();
    expect(nav.querySelector('#mobile-nav')).not.toBeNull();
    expectNoJournalLink();
  });
});

describe('NavbarComponent state', () => {
  function create(platform = 'browser'): NavbarComponent {
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: platform }],
    });
    return TestBed.runInInjectionContext(() => new NavbarComponent());
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('toggles the mobile menu from closed to open and back', () => {
    const navbar = create();
    expect(navbar.mobileOpen()).toBe(false);
    navbar.toggleMobile();
    expect(navbar.mobileOpen()).toBe(true);
    navbar.toggleMobile();
    expect(navbar.mobileOpen()).toBe(false);
  });

  it.each([false, true])('closes the mobile menu when initially %s', (initial) => {
    const navbar = create();
    navbar.mobileOpen.set(initial);
    navbar.closeMobile();
    expect(navbar.mobileOpen()).toBe(false);
  });

  it('sets scrolled above 48px and clears it at and below the boundary', () => {
    const navbar = create();
    navbar.ngOnInit();
    try {
      for (const [scrollY, expected] of [
        [49, true],
        [48, false],
        [100, true],
        [0, false],
      ] as const) {
        vi.stubGlobal('scrollY', scrollY);
        window.dispatchEvent(new Event('scroll'));
        expect(navbar.isScrolled()).toBe(expected);
      }
    } finally {
      navbar.ngOnDestroy();
    }
  });

  it('removes the browser scroll listener on destruction', () => {
    const navbar = create();
    navbar.ngOnInit();
    navbar.ngOnDestroy();
    vi.stubGlobal('scrollY', 49);
    window.dispatchEvent(new Event('scroll'));
    expect(navbar.isScrolled()).toBe(false);
  });

  it('does not register or remove a browser listener on the server', () => {
    const navbar = create('server');
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    navbar.ngOnInit();
    vi.stubGlobal('scrollY', 49);
    window.dispatchEvent(new Event('scroll'));
    expect(navbar.isScrolled()).toBe(false);
    navbar.ngOnDestroy();
    expect(add).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });
});
