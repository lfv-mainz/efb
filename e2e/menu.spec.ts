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
    for (const link of ['Flight', 'Aircraft', 'Contacts', 'Briefing']) {
      await page.locator('header nav').getByRole('link', { name: link }).click();
      await expect(page.locator('header nav a[aria-current="page"]')).toHaveText(link);
      expect(await height(), `${link} at ${width} px`).toBe(plain);
    }
  }
});

const open = async (page: import('@playwright/test').Page, hash: string) => {
  await page.goto(`./${hash}`);
  const accept = page.locator('.disclaimer button');
  if (await accept.isVisible()) await accept.click();
};
const overflow = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('reaches the cruise page through the flight tabs, and keeps them within 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, '#/wetter');
  await page.locator('header nav').getByRole('link', { name: 'Flight' }).click();
  await page.locator('.subtabs').getByRole('link', { name: 'Cruise' }).click();
  await expect(page.locator('.subtabs a[aria-current="page"]')).toHaveText('Cruise');
  await expect(page.locator('header nav').getByRole('link', { name: 'Flight' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(await overflow(page)).toBe(0);
});

// D-EQRS has the longest entries: two rpm values, the ECO mark and the longest notes.
test('keeps the filled performance page within 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, '#/leistung/D-EQRS');
  await page.getByLabel('Cruise altitude').fill('6000');
  await page.getByLabel('QNH').fill('1013');
  await page.getByLabel('Temp. aloft').fill('-25');
  await page.getByLabel('Fuel on board').fill('97');
  await expect(page.getByRole('table', { name: 'Endurance and range' })).toBeVisible();
  expect(await overflow(page)).toBe(0);
  for (const table of await page.getByRole('table').all()) {
    const box = (await table.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  }
});

test('marks the flight in the menu on the cruise page of wide screens', async ({ page }) => {
  for (const width of [736, 1024]) {
    await page.setViewportSize({ width, height: 700 });
    await open(page, '#/leistung');
    await expect(page.locator('header nav').getByRole('link', { name: 'Flight' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(await overflow(page), `at ${width} px`).toBe(0);
    // Every label fits in its own tab.
    const clipped = await page
      .locator('header nav a')
      .evaluateAll((tabs) => tabs.filter((tab) => tab.scrollWidth > tab.clientWidth).map((tab) => tab.textContent));
    expect(clipped, `at ${width} px`).toEqual([]);
  }
});

// The A210 sheet has the longest English entries.
test('keeps the speeds page within 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, '#/speeds/D-EWER');
  await expect(page.getByRole('table', { name: 'Traffic pattern' })).toBeVisible();
  expect(await overflow(page)).toBe(0);
});

// D-MMZG has every button: documents, website and the calculators.
test('keeps the aircraft page within 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, '#/steckbrief/D-MMZG');
  await expect(page.getByRole('link', { name: 'Documents' })).toBeVisible();
  expect(await overflow(page)).toBe(0);
});

test('lists what each aircraft offers below its name on a phone, beside it on a wide screen', async ({ page }) => {
  for (const [width, below] of [
    [320, true],
    [390, true],
    [1024, false],
  ] as const) {
    await page.setViewportSize({ width, height: 700 });
    await open(page, '#/einstellungen');
    const row = page.locator('label.row', { hasText: 'D-EUKS' });
    const box = (await row.boundingBox())!;
    const flags = (await row.locator('.flags').boundingBox())!;
    const checkbox = (await row.getByRole('checkbox').boundingBox())!;
    // Below the name they start right after the checkbox; beside it, far to the right.
    expect(flags.x - box.x < 60, `at ${width} px`).toBe(below);
    expect(flags.y > checkbox.y + checkbox.height / 2, `at ${width} px`).toBe(below);
    expect(checkbox.width, `at ${width} px`).toBeGreaterThan(20);
    expect(await overflow(page), `at ${width} px`).toBe(0);
  }
});
