import { expect, test } from '@playwright/test';

test('works offline after the first visit', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright cannot test service workers offline here');
  await page.goto('/');
  await page.getByRole('button', { name: 'Verstanden' }).click();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.goto('/#/flugzeuge');
  await expect(page.getByText('D-EUPS')).toBeVisible();
});
