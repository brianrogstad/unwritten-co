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
