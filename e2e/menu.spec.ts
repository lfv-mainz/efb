import { expect, test } from '@playwright/test';

// The longest labels are the English ones.
test.use({ locale: 'en-GB' });

test('keeps the same height, whichever page is selected', async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 600 });
    await page.goto('./#/wetter');
    const accept = page.locator('.disclaimer button');
    if (await accept.isVisible()) await accept.click();
    const height = async () => (await page.locator('header nav').boundingBox())!.height;
    const plain = await height();
    for (const link of ['T/O & Ldg', 'Airfield', 'M&B']) {
      await page.getByRole('link', { name: link }).click();
      await expect(page.locator('header nav a[aria-current="page"]')).toHaveText(link);
      expect(await height(), `${link} at ${width} px`).toBe(plain);
    }
  }
});
