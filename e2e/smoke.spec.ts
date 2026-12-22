import { expect, test } from '@playwright/test';

// The 2-page journey: home, About through the navbar, then browser Back.
// Any console error or uncaught page error along the way fails the run.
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
