import { expect, test } from './fixtures';

// Visual treatment that has to hold: unwritten-ops projects/unwritten-co/specs/design-spec.md.
const INK = 'rgb(28, 24, 18)';
const WIDTHS = [375, 768, 1024, 1280, 1600];
const PAGES = ['/', '/about', '/privacy'];

test('without the photo host the hero stays ink behind its words', async ({ page }) => {
  await page.route(/^https:\/\/images\.unsplash\.com\//, (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('main section[aria-label="Hero"] h1')).toBeVisible();
  await expect(page.locator('.hero__bg')).toHaveCSS('background-color', INK);
});

test('every page fits each breakpoint, under the paper grain, inside 1400px', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const seen = await page.evaluate(() => {
        const grain = getComputedStyle(document.body, '::before');
        const boxes = document.querySelectorAll('.navbar__inner, .hero__content, .container');
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          grain: grain.backgroundImage.startsWith('url(') ? grain.opacity : 'none',
          widest: Math.max(...[...boxes].map((box) => box.getBoundingClientRect().width)),
        };
      });
      expect(seen, `${path} at ${width}`).toMatchObject({ overflow: 0, grain: '0.04' });
      expect(seen.widest, `${path} at ${width}`).toBeLessThanOrEqual(1400);
    }
  }
});

test('motion runs as designed: sections reveal, the navbar turns to glass, links underline', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const bar = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(bar).not.toHaveClass(/navbar--scrolled/);

  for (const section of await page.locator('main section').all()) {
    for (const item of await section.locator('.reveal').all()) {
      await item.scrollIntoViewIfNeeded();
      await expect(item).toHaveClass(/is-visible/);
    }
  }
  await expect(bar).toHaveClass(/navbar--scrolled/);

  // The navbar and footer are the surfaces every page shares.
  for (const path of PAGES) {
    await page.goto(path);
    const link = page.getByRole('contentinfo').getByRole('link', { name: 'About', exact: true });
    const underline = () => link.evaluate((a) => parseFloat(getComputedStyle(a, '::after').width));
    await link.scrollIntoViewIfNeeded();
    expect(await underline(), path).toBe(0);
    await link.hover();
    await expect.poll(underline, path).toBeGreaterThan(0);
    await page.mouse.move(0, 0);
  }
});
