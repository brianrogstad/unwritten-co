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

// axe can't judge words over a photograph, so read the pixels behind them.
for (const [width, height] of [
  [320, 568],
  [375, 780],
  [667, 375],
  [844, 390],
  [1280, 600],
  [1280, 800],
  [1366, 768],
  [1440, 900],
]) {
  test(`the name over the home photo reads at 4.5:1 at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/');
    const loaded = await page
      .waitForFunction(() => {
        const photo = document.querySelector<HTMLImageElement>('.hero__image');
        return !!photo && photo.complete && photo.naturalWidth > 0;
      })
      .then(() => true)
      .catch(() => false);
    test.skip(!loaded, 'the photo host did not answer');
    await page.evaluate(() => document.fonts.ready);
    const eyebrow = page.getByTestId('hero-eyebrow');
    const clip = await eyebrow.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const { x, y, width, height } = range.getBoundingClientRect();
      return { x, y, width, height };
    });
    const colour = await eyebrow.evaluate((el) => getComputedStyle(el).color);
    // The letters go and the shade behind them stays.
    await eyebrow.evaluate((el) => (el.style.color = 'transparent'));
    const behind = (await page.screenshot({ clip })).toString('base64');
    const lowest = await page.evaluate(
      async ([png, text]) => {
        const picture = new Image();
        picture.src = `data:image/png;base64,${png}`;
        await picture.decode();
        const canvas = document.createElement('canvas');
        canvas.width = picture.width;
        canvas.height = picture.height;
        const context = canvas.getContext('2d')!;
        context.drawImage(picture, 0, 0);
        const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
        const [r, g, b, alpha = 1] = text.match(/[\d.]+/g)!.map(Number);
        const luminance = (rgb: number[]) => {
          const [x, y, z] = rgb.map((n) => {
            const v = n / 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * x + 0.7152 * y + 0.0722 * z;
        };
        let worst = 21;
        for (let i = 0; i < data.length; i += 4) {
          const ground = [data[i], data[i + 1], data[i + 2]];
          const letters = ground.map((v, c) => alpha * [r, g, b][c] + (1 - alpha) * v);
          const [a, z] = [luminance(letters), luminance(ground)];
          worst = Math.min(worst, (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05));
        }
        return worst;
      },
      [behind, colour],
    );
    expect(lowest).toBeGreaterThanOrEqual(4.5);
  });
}
