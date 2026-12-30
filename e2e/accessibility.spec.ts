import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

// WCAG conformance: unwritten-ops projects/unwritten-co/specs/accessibility-spec.md.
const PAGES = ['/', '/about', '/privacy'];
const PHONE = { width: 375, height: 760 };

const open = async (page: Page, path: string) => {
  await page.goto(path);
  await expect(page.locator('main h1')).toBeVisible();
};

// The area that answers a tap, which a ::before can make larger than the text.
const hitArea = (control: Locator) =>
  control.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const extra = getComputedStyle(el, '::before');
    const grow = (side: string) =>
      extra.content === 'none' ? 0 : -parseFloat(extra.getPropertyValue(side));
    return {
      width: Math.round(box.width + grow('left') + grow('right')),
      height: Math.round(box.height + grow('top') + grow('bottom')),
    };
  });

for (const path of PAGES) {
  test(`${path}: axe reports nothing, inside a banner, main and footer`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, path);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
  });

  test(`${path}: every focused control wears a ring that reads on its ground`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'Safari leaves links out of the Tab order by default');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, path);

    const stops = await page.locator('a[href]:visible, button:visible').count();
    for (let i = 0; i < stops; i++) {
      await page.keyboard.press('Tab');
      const ring = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const style = getComputedStyle(el);
        // Brass-light (>=3:1) on the dark surfaces, the text-safe brass on the pale ones.
        const dark = !!el.closest('footer, .navbar:not(.navbar--light-bg)');
        return {
          name: el.textContent?.trim(),
          style: style.outlineStyle,
          width: style.outlineWidth,
          color: style.outlineColor,
          want: dark ? 'rgb(212, 160, 23)' : 'rgb(128, 96, 10)',
        };
      });
      expect(ring, `${ring.name}`).toMatchObject({
        style: 'solid',
        width: '2px',
        color: ring.want,
      });
    }
  });

  test(`${path}: reflows at 320px with loose text spacing`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, path);
    await page.evaluate(() => {
      for (const el of document.querySelectorAll<HTMLElement>('body *')) {
        el.style.setProperty('line-height', '1.5', 'important');
        el.style.setProperty('letter-spacing', '0.12em', 'important');
        el.style.setProperty('word-spacing', '0.16em', 'important');
      }
    });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test('the menu is a disclosure: Enter opens it, Escape closes it and hands focus back', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await open(page, '/');
  const toggle = page.getByRole('button', { name: 'Toggle navigation' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#mobile-nav a')).toBeVisible();
  await expect(page.locator('[role="menu"]')).toHaveCount(0);

  // Focused directly: Safari leaves links out of the Tab order by default.
  await page.locator('#mobile-nav a').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#mobile-nav')).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});

test('on a phone the navbar and footer controls take a 44px tap', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, '/');
  const controls = [
    page.getByTestId('navbar-logo'),
    page.getByRole('button', { name: 'Toggle navigation' }),
    ...(await page.getByRole('contentinfo').getByRole('link').all()),
  ];
  for (const control of controls) {
    const area = await hitArea(control);
    expect(area.width, await control.innerText()).toBeGreaterThanOrEqual(44);
    expect(area.height, await control.innerText()).toBeGreaterThanOrEqual(44);
  }

  await page.setViewportSize({ width: 1280, height: 800 });
  const about = await hitArea(page.getByTestId('nav-about'));
  expect(about.height).toBeGreaterThanOrEqual(44);
});

test('footer links stacked beside the brand take a 44px tap that stays their own', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, '/');
  let previousBottom = 0;
  for (const link of await page.getByRole('contentinfo').getByRole('link').all()) {
    const { height } = await hitArea(link);
    expect(height, await link.innerText()).toBeGreaterThanOrEqual(44);
    const top = await link.evaluate(
      (el) =>
        el.getBoundingClientRect().top +
        window.scrollY +
        parseFloat(getComputedStyle(el, '::before').top),
    );
    expect(top, await link.innerText()).toBeGreaterThanOrEqual(previousBottom - 0.5);
    previousBottom = top + height;
  }
});

test('reduced motion stops every transition and the underline sweep', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/');
  const moving = await page.evaluate(() =>
    [...document.querySelectorAll('body *')].flatMap((el) =>
      ['', '::before', '::after']
        .map((pseudo) => getComputedStyle(el, pseudo || null))
        .filter((style) => style.transitionDuration.split(',').some((d) => parseFloat(d) > 0))
        .map(() => el.className.toString() || el.tagName),
    ),
  );
  expect(moving).toEqual([]);
});
