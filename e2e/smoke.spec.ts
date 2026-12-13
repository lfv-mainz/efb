import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const weather = readFileSync('src/weather/fixtures/brightsky.json', 'utf8');

test.use({ serviceWorkers: 'block' });

test('shows the weather', async ({ page }) => {
  await page.route('https://api.brightsky.dev/**', (route) =>
    route.fulfill({
      body: weather,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Verstanden' }).click();
  await expect(page.getByText(/Mainz-Lerchenberg/).first()).toBeVisible();
});
