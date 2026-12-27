import { expect, test, type Page } from '@playwright/test';

// The 2-page journey: home, About through the navbar, then browser Back.
// Any console error or uncaught page error along the way fails the run.
const ORIGIN = 'https://theunwrittencompany.com';

// Exactly one canonical and one og:url, both naming the page on screen.
async function expectAddress(page: Page, path: string): Promise<void> {
  const canonical = page.locator('link[rel="canonical"]');
  const ogUrl = page.locator('meta[property="og:url"]');
  await expect(canonical).toHaveCount(1);
  await expect(ogUrl).toHaveCount(1);
  await expect(canonical).toHaveAttribute('href', ORIGIN + path);
  await expect(ogUrl).toHaveAttribute('content', ORIGIN + path);
}

for (const [size, viewport] of [
  ['desktop', { width: 1280, height: 800 }],
  ['phone', { width: 390, height: 844 }],
] as const) {
  test(`canonical and og:url follow entry, click, Back and Forward (${size})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route(/^https:\/\/www\.googletagmanager\.com\//, (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
    );
    const about = page.locator('main.about h1');

    await page.goto('/about');
    await expect(about).toBeVisible();
    await expectAddress(page, '/about');

    await page.goto('/');
    await expectAddress(page, '/');

    await page
      .getByRole('contentinfo')
      .getByRole('link', { name: 'About', exact: true })
      .click();
    await expect(about).toBeVisible();
    await expect(page).toHaveTitle('About | Unwritten Co.');
    await expectAddress(page, '/about');

    await page.goBack();
    await expectAddress(page, '/');

    await page.goForward();
    await expect(about).toBeVisible();
    await expectAddress(page, '/about');
  });
}

test('home → About → back renders both routes without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  // GA4 would count every run as a visit. Answer its loader locally instead.
  await page.route(/^https:\/\/www\.googletagmanager\.com\//, (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
  );

  await page.goto('/');
  const hero = page.locator('main section[aria-label="Hero"] h1');
  await expect(hero).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'About', exact: true })
    .click();
  await expect(page).toHaveURL((url) => url.pathname === '/about');
  await expect(page.locator('main.about h1')).toHaveText('Unwritten Co.');

  await page.goBack();
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(hero).toBeVisible();

  expect(errors, 'console or page errors on the journey').toEqual([]);
});
