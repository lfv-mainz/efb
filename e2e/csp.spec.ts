import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

const weather = readFileSync('src/weather/fixtures/brightsky.json', 'utf8');
const PAGES = ['wetter', 'flugplatz', 'mb/D-EUKS', 'tl/D-EUKS', 'leistung/D-EUKS', 'speeds/D-EUKS', 'notfall'];

test('has a content security policy that blocks nothing the app uses', async ({ page }) => {
  await page.route('https://api.brightsky.dev/**', (route) =>
    route.fulfill({ body: weather, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } }),
  );
  await page.addInitScript(() => {
    const blocked: string[] = [];
    Object.assign(window, { blocked });
    document.addEventListener('securitypolicyviolation', (e) => blocked.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await page.goto('/');
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Verstanden' }).click();
  for (const hash of PAGES) {
    await page.goto(`/#/${hash}`);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => (window as unknown as { blocked: string[] }).blocked), hash).toEqual([]);
  }
});
