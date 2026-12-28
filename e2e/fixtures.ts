import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

// GA4 would count every run as a visit. Answer its loader locally instead.
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(/^https:\/\/www\.googletagmanager\.com\//, (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
    );
    await use(page);
  },
});
