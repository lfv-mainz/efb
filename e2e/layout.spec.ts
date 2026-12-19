import { expect, test, type Page } from '@playwright/test';

// An iPhone with the app on the home screen, below the status bar.
test.use({ viewport: { width: 393, height: 790 } });

const open = async (page: Page, hash: string) => {
  await page.goto(`./${hash}`);
  const accept = page.locator('.disclaimer button');
  if (await accept.isVisible()) await accept.click();
};
const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!;

test('shows most of the mass and balance graph without scrolling on a phone', async ({ page }) => {
  await open(page, '#/mb/D-ETIK');
  expect((await box(page, '.envelope')).y).toBeLessThan(610);
  // Still large enough to type into with a thumb.
  expect((await box(page, '.fields input')).height).toBeGreaterThanOrEqual(36);
});
for (const hash of ['#/mb/D-ETIK', '#/leistung/D-ETIK']) {
  test(`clears from beside the callsign on ${hash}`, async ({ page }) => {
    await open(page, hash);
    const clear = (await page.getByRole('button', { name: 'Eingaben leeren' }).boundingBox())!;
    const callsign = await box(page, 'header h1');
    expect(clear.y).toBeLessThan(callsign.y + callsign.height);
    // To the right of the callsign.
    expect(clear.x).toBeGreaterThan(callsign.x + callsign.width);
  });
}
test('shows the distances higher up on a phone', async ({ page }) => {
  await open(page, '#/tl/D-ETIK');
  expect((await box(page, 'table.distances')).y).toBeLessThan(580);
});

const bottom = async (page: Page, selector: string) => {
  const { y, height } = await box(page, selector);
  return y + height;
};

// Phone, and the smallest iPad in landscape.
for (const [width, height] of [
  [393, 790],
  [1133, 744],
] as const) {
  test(`fits the whole mass and balance graph on a ${width} by ${height} screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, '#/mb/D-ETIK');
    expect(await bottom(page, '.envelope')).toBeLessThanOrEqual(height);
  });
}
test('shows take-off, performance and speeds without scrolling on an iPad in landscape', async ({ page }) => {
  await page.setViewportSize({ width: 1133, height: 744 });
  for (const [hash, last] of [
    ['#/tl/D-ETIK', 'table.distances'],
    ['#/leistung/D-ETIK', '.fields'],
    ['#/speeds/D-ETIK', 'table.pattern'],
  ] as const) {
    await open(page, hash);
    expect(await bottom(page, last), hash).toBeLessThanOrEqual(744);
  }
});

test('is laid out like an app: title on top, menu at the bottom of a phone', async ({ page }) => {
  await open(page, '#/mb/D-ETIK');
  const title = await box(page, 'header h1');
  expect(title.y).toBeLessThan(40);
  const nav = await box(page, 'header nav');
  expect(nav.y + nav.height).toBeCloseTo(790, 0);
  expect(await bottom(page, '.envelope')).toBeLessThanOrEqual(nav.y);
  // The end of a long page scrolls clear of the menu.
  await open(page, '#/flugplatz');
  await page.evaluate(() => window.scrollTo(0, 100_000));
  await expect.poll(async () => (await bottom(page, 'main')) <= 791).toBe(true);
});
test('has the menu down the left side of an iPad', async ({ page }) => {
  await page.setViewportSize({ width: 1133, height: 744 });
  await open(page, '#/mb/D-ETIK');
  const nav = await box(page, 'header nav');
  expect(nav.x).toBe(0);
  // Every label fits the rail.
  const cut = await page
    .locator('header nav a')
    .evaluateAll((links) => links.filter((a) => a.scrollWidth > a.clientWidth).map((a) => a.textContent));
  expect(cut).toEqual([]);
  expect(nav.width).toBeLessThan(80);
  // The title starts beside the rail, above the content.
  expect((await box(page, 'header h1')).x).toBeGreaterThanOrEqual(nav.width);
  expect(nav.y + nav.height).toBeLessThanOrEqual(744);
  expect((await box(page, 'main .fields')).x).toBeGreaterThanOrEqual(nav.width);
  // The rail starts under the title row, so that the badge shows whole: also with the room a
  // home-screen app on iOS adds above the header.
  for (const top of ['0px', '12px']) {
    await page.addStyleTag({ content: `:root { --top: ${top}; }` });
    const gap = (await box(page, 'header nav')).y - (await bottom(page, '.brand'));
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThanOrEqual(1);
  }
});

test('has the refresh and clear buttons in the top bar', async ({ page }) => {
  for (const [hash, names] of [
    ['#/mb/D-ETIK', ['Eingaben leeren']],
    ['#/tl/D-ETIK', ['Massen aus M&B und Wetter neu übernehmen', 'Eingaben leeren']],
    ['#/leistung/D-ETIK', ['Kraftstoff aus M&B und Wetter neu übernehmen', 'Eingaben leeren']],
    ['#/blatt/D-ETIK', ['Alle Eingaben dieses Flugs löschen']],
  ] as const) {
    await open(page, hash);
    for (const name of names) {
      const button = page.locator('header').getByLabel(name, { exact: true });
      const { y, height, x, width } = (await button.boundingBox())!;
      expect(y + height, `${name} on ${hash}`).toBeLessThan(70);
      expect(x + width, `${name} on ${hash}`).toBeLessThanOrEqual(393);
    }
  }
});

test('puts the buttons of the top bar on whole pixels, so that they line up on screen', async ({ page }) => {
  for (const [width, height] of [
    [393, 790],
    [500, 700],
    [1133, 744],
  ] as const) {
    await page.setViewportSize({ width, height });
    // A type that takes two lines in the bar, and a page with one line under its title.
    for (const hash of ['#/tl/D-ETIK', '#/leistung/D-ETIK', '#/blatt/D-ETIK', '#/mb/D-ELHW', '#/wetter']) {
      await open(page, hash);
      const boxes = await page
        .locator(width < 700 ? '.brand :is(a, button)' : '.title-action :is(a, button)')
        .evaluateAll((els) =>
          els.map((el) => {
            const { x, y, width: w, height: h } = el.getBoundingClientRect();
            return [x, y, w, h];
          }),
        );
      const where = `${hash} at ${width}`;
      expect(
        boxes.flat().filter((n) => !Number.isInteger(n)),
        where,
      ).toEqual([]);
      expect(new Set(boxes.map(([, y, w, h]) => `${y}/${w}/${h}`)), where).toEqual(
        // On phones the buttons sit 8 px down, on wider screens 4.
        new Set(boxes.length ? [`${width < 700 ? 8 : 4}/44/44`] : []),
      );
    }
  }
});

test('keeps the buttons of the top bar square with the longer English words', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'en-GB', viewport: { width: 393, height: 790 } });
  const page = await context.newPage();
  await page.goto('http://localhost:4173/#/tl/D-MMZH');
  await page.locator('.disclaimer button').click();
  const sizes = await page
    .locator('.brand')
    .locator('a, button')
    .evaluateAll((els) => els.map((el) => `${el.clientWidth}x${el.clientHeight}/${el.scrollWidth}`));
  expect(new Set(sizes)).toEqual(new Set(['44x44/44']));
  await context.close();
});

test('centres the disclaimer of the start on the screen', async ({ page }) => {
  for (const [width, height] of [
    [393, 790],
    [1133, 744],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    const words = await box(page, '.disclaimer p');
    const button = await box(page, '.disclaimer button');
    const title = await box(page, '.disclaimer h1');
    // As much room above the block as below it, and the button in the middle.
    expect(Math.abs(title.y - (height - (button.y + button.height))), `${width} above/below`).toBeLessThan(40);
    expect(button.x + button.width / 2, `${width} button`).toBeCloseTo(width / 2, -1);
    expect(words.x + words.width / 2, `${width} text`).toBeCloseTo(width / 2, -1);
  }
});

test('lines up the edges of the tabs with the bar', async ({ page }) => {
  for (const [width, height] of [
    [393, 790],
    [1133, 744],
  ] as const) {
    await page.setViewportSize({ width, height });
    await open(page, '#/mb/D-MMZH');
    const tabs = await box(page, '.subtabs');
    const last = await box(page, width < 700 ? 'header .emergency' : '.title-action button');
    expect(Math.abs(last.x + last.width - (tabs.x + tabs.width)), `${width} right edge`).toBeLessThanOrEqual(1);
    if (width < 700) expect((await box(page, '.brand img')).x, 'left edge').toBeCloseTo(tabs.x, 0);
    // Right under the aircraft row.
    const strip = await box(page, '.aircraft-strip');
    expect(tabs.y - (strip.y + strip.height), `${width} above`).toBeLessThanOrEqual(1);
  }
});

test('has the emergency button at the lower left of an iPad, at the top right of a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1133, height: 744 });
  await open(page, '#/mb/D-ETIK');
  const emergency = await box(page, 'header .emergency');
  const entry = await box(page, 'header nav a[href="#/info"]');
  // Like the entries of the menu: as wide and as high, below the last one.
  expect(emergency.width).toBeCloseTo(entry.width, -1);
  expect(emergency.height).toBeCloseTo(entry.height, -1);
  expect(emergency.x).toBeCloseTo(entry.x, -1);
  expect(744 - (emergency.y + emergency.height)).toBeLessThanOrEqual(8);
  expect(entry.y + entry.height).toBeLessThanOrEqual(emergency.y);
  await expect(page.locator('header .emergency')).toHaveText('Notfall', { useInnerText: true });
  // Written like the entries too.
  const font = (selector: string) => page.locator(selector).evaluate((el) => getComputedStyle(el).font);
  expect(await font('header .emergency .label')).toBe(await font('header nav a[href="#/info"]'));
  await page.locator('header .emergency').click();
  await expect(page).toHaveURL(/#\/notfall$/);
  await page.setViewportSize({ width: 393, height: 790 });
  const phone = await box(page, 'header .emergency');
  expect(phone.y).toBeLessThan(20);
  expect(phone.x).toBeGreaterThan(300);
  await expect(page.locator('header .emergency')).toHaveText('', { useInnerText: true });
});

test('shows the settings in two columns on an iPad, in one on a phone', async ({ page }) => {
  for (const [width, height, beside] of [
    [1133, 744, true],
    [744, 1133, false],
    [393, 790, false],
  ] as const) {
    await page.setViewportSize({ width, height });
    await open(page, '#/einstellungen');
    const language = await box(page, '.picker');
    const planes = await box(page, 'label.row:has-text("D-ELHW")');
    expect(planes.x > language.x + language.width, `${width}`).toBe(beside);
    if (beside) expect(planes.y, `${width}`).toBeLessThan(language.y + 100);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}`).toBeLessThanOrEqual(width);
  }
});

test('lines up the names and numbers of the call buttons', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'en-GB', viewport: { width: 393, height: 790 } });
  const page = await context.newPage();
  await page.goto('http://localhost:4173/#/notfall');
  await page.getByRole('button', { name: 'On the ground' }).click();
  const rows = await page.locator('.view a.wide').evaluateAll((links) =>
    links.map((a) => {
      const name = a.querySelector('span')!;
      const dial = a.querySelector('.dial');
      const box = a.getBoundingClientRect();
      return `${Math.round(name.getBoundingClientRect().left)} ${dial ? Math.round(box.right - dial.getBoundingClientRect().right) : '-'} ${Math.round(box.height)}`;
    }),
  );
  expect(rows).toHaveLength(5);
  const all = rows.join(' | ');
  // 112 has no number beside it: names and heights match on all five, the numbers on the other four.
  expect(new Set(rows.map((row) => row.replace(/ \S+ /, ' '))).size, all).toBe(1);
  expect(new Set(rows.slice(1)).size, all).toBe(1);
  await context.close();
});

test('draws lines only between the weather values, none above or below the table', async ({ page }) => {
  await open(page, '#/wetter');
  const table = page.locator('.readings').first();
  await expect(table).toHaveCSS('border-top-width', '0px');
  await expect(table).toHaveCSS('border-bottom-width', '0px');
});

test('gives the top bar of a phone room above and below its buttons', async ({ page }) => {
  for (const hash of ['#/wetter', '#/tl/D-ETIK']) {
    await open(page, hash);
    const bar = await box(page, '.brand');
    const button = await box(page, 'header .emergency');
    expect(button.y - bar.y, `${hash} above`).toBe(8);
    // The aircraft row below draws the line under the bar.
    expect(bar.y + bar.height - (button.y + button.height), `${hash} below`).toBe(8);
  }
});

test('has the same space on every side of the emergency button of a phone', async ({ page }) => {
  for (const hash of ['#/mb/D-ETIK', '#/tl/D-ETIK']) {
    await open(page, hash);
    const header = await box(page, 'header');
    const button = await box(page, 'header .emergency');
    const neighbour = (await page.locator('.title-action :is(a, button)').last().boundingBox())!;
    expect(
      [button.y - header.y, 393 - (button.x + button.width), button.x - (neighbour.x + neighbour.width)],
      hash,
    ).toEqual([8, 8, 8]);
    // The page keeps the same edges as the bar.
    expect((await box(page, '.subtabs')).x, hash).toBe(8);
  }
});
