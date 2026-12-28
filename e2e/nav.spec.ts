import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const home = (page: Page) => page.locator('main section[aria-label="Hero"] h1');
const about = (page: Page) => page.locator('main.about h1');

// On a narrow screen the navbar's links sit behind its toggle.
async function followNavbarAbout(page: Page): Promise<void> {
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  const toggle = nav.getByRole('button', { name: 'Toggle navigation' });
  if (await toggle.isVisible()) {
    await toggle.click();
    await nav.locator('#mobile-nav').getByRole('link', { name: 'About', exact: true }).click();
  } else {
    await nav.getByRole('link', { name: 'About', exact: true }).click();
  }
}

test('the navbar goes home → About → home, and each route renders its page', async ({ page }) => {
  await page.goto('/');
  await expect(home(page)).toBeVisible();

  await followNavbarAbout(page);
  await expect(page).toHaveURL((url) => url.pathname === '/about');
  await expect(about(page)).toHaveText('Unwritten Co.');
  await expect(home(page)).toHaveCount(0);

  await page.getByTestId('navbar-logo').click();
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(home(page)).toBeVisible();
  await expect(about(page)).toHaveCount(0);
});

// Current behaviour, on purpose: there is no not-found page. The local server answers an
// unknown path with the app; GitHub Pages answers it with a 404 status, so this is local only.
test('an unknown address lands on the home page', async ({ page }) => {
  test.skip(!!process.env['E2E_BASE_URL'], 'static Pages serves its own 404 for unknown paths');
  await page.goto('/nonexistent');
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(home(page)).toBeVisible();
});
