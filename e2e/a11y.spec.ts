import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

for (const path of ['/', '/about', '/privacy']) {
  test(`${path} has no serious or critical accessibility violations`, async ({ page }) => {
    // Sections that fade in on scroll are fully drawn under reduced motion, so axe reads them.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).analyze();
    const blocking = violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);

    expect(blocking).toEqual([]);
  });
}
