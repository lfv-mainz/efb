import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 393, height: 790 }, colorScheme: 'dark', serviceWorkers: 'block' });

const PICTURE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="782" height="391"><rect width="782" height="391"/></svg>';

test('zooms around the middle of the view, on a dark ground in dark mode', async ({ page }) => {
  await page.route('**/meteogram.svg*', (route) => route.fulfill({ contentType: 'image/svg+xml', body: PICTURE }));
  await page.goto('./#/wetter');
  const accept = page.locator('.disclaimer button');
  if (await accept.isVisible()) await accept.click();
  await page.getByRole('button', { name: 'Meteogramm Mainz vergrößern' }).click();

  const view = page.locator('.overlay-scroll');
  // Where the middle of the view is, as a share of the picture's width.
  const middle = () => view.evaluate((el) => (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth);
  await expect.poll(middle).toBeCloseTo(0.5, 2);
  await page.getByRole('button', { name: 'Vergrößern', exact: true }).click();
  await expect.poll(middle).toBeCloseTo(0.5, 2);

  // After moving to another part, that part stays in the middle.
  await view.evaluate((el) => (el.scrollLeft = el.scrollWidth * 0.75 - el.clientWidth / 2));
  await page.getByRole('button', { name: 'Vergrößern', exact: true }).click();
  await expect.poll(middle).toBeCloseTo(0.75, 2);
  await page.getByRole('button', { name: 'Verkleinern' }).click();
  await expect.poll(middle).toBeCloseTo(0.75, 2);

  await expect(page.locator('.overlay')).toHaveCSS('background-color', 'rgb(18, 20, 28)');
});
