# EFB App Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An installable, offline-capable web app for LFV Mainz pilots with the fleet, document links and current weather near EDFZ. Calculators follow in a later plan.

**Architecture:** A static React app on GitHub Pages. Aircraft data is YAML in the repository, validated and converted to JSON before every build and test. Weather is read in the browser from Bright Sky and the last report is kept on the device; a service worker caches the app.

**Tech Stack:** TypeScript (strict), React, Vite, `vite-plugin-pwa`, `zod`, `yaml`, `tsx`, Vitest, Testing Library, Playwright. Latest stable versions, Node 26.

**Spec:** `docs/superpowers/specs/2026-12-13-efb-design.md`

## Global Constraints

- All user-facing text is German.
- All data and results are estimates only, not for proper flight planning. Every screen says so.
- No backend, login or pilot data on a server.
- Pages carry `<meta name="robots" content="noindex, nofollow">`.
- Document links are any `https` address. Links to `lfv-mainz.cloud` are never public share links (path containing `/s/`).
- `docs-private/` is in `.gitignore` before the first commit.
- Offline and old data must never look current.
- Code: no mutation, no `any`, files under 400 lines, functions under 50, errors never swallowed silently.

## Review Focus

1. Bright Sky returns `null` for a value (e.g. wind): show `–`, never `0`. (Task 4)
2. Offline on first use of weather: explain that there is no report yet, no blank screen. (Task 5)
3. Stored data is corrupt, from an older version, or storage throws: ignore it, do not crash. (Tasks 1, 4)
4. Device clock is wrong, so the report lies in the future: treat as stale. (Task 4)
5. Update check while offline: "last checked" does not move. (Task 6)

## Files

```
data/fleet.yaml                               all aircraft, with their document links
scripts/aircraft-schema.ts, build-data.ts     validate YAML, write src/generated/aircraft.json
src/App.tsx, route.ts, storage.ts             frame, hash routing, safe localStorage
src/disclaimer/                               first-start confirmation
src/aircraft/                                 list and detail screens
src/weather/                                  parse, fetch, cache, screen
src/pwa/                                      update prompt and last-checked time
e2e/                                          Playwright tests
.github/workflows/deploy.yml
```

---

### Task 1: Project scaffold and first-start disclaimer

**Files:**
- Create: `.gitignore`, `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.setup.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/storage.ts`, `src/disclaimer/Disclaimer.tsx`
- Test: `src/storage.test.ts`, `src/App.test.tsx`

**Interfaces:**
- Produces: `readStored<T>(key: string, parse: (raw: unknown) => T | null): T | null` and `writeStored(key: string, value: unknown): void` in `src/storage.ts`; neither throws. Scripts `dev`, `build`, `test`, `typecheck`.

- [ ] **Step 1: Initialise.** `git init -b main`; write `.gitignore` with `docs-private/`, `node_modules/`, `dist/`, `src/generated/`, `.env*`, `test-results/`, `playwright-report/`. Run `git check-ignore docs-private/x.pdf`; expected output `docs-private/x.pdf`.
- [ ] **Step 2: Install** the tech stack. `tsconfig` strict; Vite `base` is `process.env.BASE_PATH ?? '/'`; `index.html` has `lang="de"`, the robots meta and title `LFV Mainz EFB`.
- [ ] **Step 3: Write failing tests**

```ts
it('returns null for corrupt JSON', () => {
  localStorage.setItem('k', '{oops');
  expect(readStored('k', () => 'x')).toBeNull();
});
it('does not throw when storage is unavailable', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
  expect(() => writeStored('k', 1)).not.toThrow();
});
it('asks for confirmation once', async () => {
  const first = render(<App />);
  expect(screen.getByText(DISCLAIMER)).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Verstanden' }));
  first.unmount();
  render(<App />);
  expect(screen.queryByRole('button', { name: 'Verstanden' })).toBeNull();
  expect(screen.getByText('Nur zur Abschätzung.')).toBeVisible();
});
```

`DISCLAIMER` is exported from `Disclaimer.tsx`: `Alle Daten und Ergebnisse sind nur Schätzwerte und nicht für die Flugplanung geeignet. Maßgeblich sind das Flughandbuch und die amtlichen Quellen.`

- [ ] **Step 4:** `npm test` fails (modules missing).
- [ ] **Step 5: Implement.** Confirmation stored under `efb.disclaimer.v1`. Footer `Nur zur Abschätzung.` on every screen. Log storage errors with `console.warn` and the key.
- [ ] **Step 6:** `npm test && npm run typecheck && npm run build` all pass.
- [ ] **Step 7:** Commit `feat: scaffold app with first-start disclaimer`.

### Task 2: Aircraft data pipeline

**Files:**
- Create: `scripts/aircraft-schema.ts`, `scripts/build-data.ts`, `data/fleet.yaml`
- Modify: `package.json` (`build:data` runs before `dev`, `build`, `test`, `typecheck`)
- Test: `scripts/aircraft-schema.test.ts`

**Interfaces:**
- Produces: type `Aircraft = { registration: string; type: string; category: 'motor' | 'ul'; documentsUrl: string | null }`; `parseFleet(raw: unknown): Aircraft[]` (throws, returns sorted by registration); `src/generated/aircraft.json`.

- [ ] **Step 1: Write failing tests**

```ts
const ok = { registration: 'D-EUPS', type: 'Robin DR 401', category: 'motor', documentsUrl: null };
const one = (patch: object) => parseFleet([{ ...ok, ...patch }]);
it('accepts a valid aircraft without a link', () => expect(one({})).toEqual([ok]));
it.each(['https://lfv-mainz.cloud/f/123', 'https://edfz.de/doc.pdf'])('accepts %s', (documentsUrl) =>
  expect(one({ documentsUrl })[0].documentsUrl).toBe(documentsUrl));
it.each(['http://edfz.de/doc.pdf', 'javascript:alert(1)', 'https://lfv-mainz.cloud/s/abc',
  'https://lfv-mainz.cloud/index.php/s/abc'])(
  'rejects %s', (documentsUrl) => expect(() => one({ documentsUrl })).toThrow('D-EUPS'));
it('rejects a bad registration', () => expect(() => one({ registration: 'DEUPS' })).toThrow());
it('rejects unknown keys', () => expect(() => one({ emty: 1 })).toThrow());
it('rejects duplicates', () => expect(() => parseFleet([ok, ok])).toThrow('D-EUPS'));
```

- [ ] **Step 2:** `npm test` fails.
- [ ] **Step 3: Implement** the schema (registration `^D-([A-Z]{4}|\d{4})$`) and the build script. Errors name the registration of the bad entry.
- [ ] **Step 4: Write `data/fleet.yaml`**, a list with one entry per aircraft, all with `documentsUrl: null`, and a comment at the top: any `https` link; for the club cloud paste the folder's internal link, not a public share.
  motor: D-EQRS `Aquila A211i`, D-EZHS `Aquila A211i`, D-EUKS `Aquila A211 GX`, D-EQBK `Aquila A211 GX`, D-EWER `Aquila A210`, D-EUPS `Robin DR 401`, D-ELHW `Cirrus SR20 G6`, D-EUMZ `Cirrus SR20 G1`, D-ETIK `Piper PA-28-161 Warrior III`;
  ul: D-MMZG `FK9 Mk VI`, D-MMZH `FK9 Mk VI`, D-MMZD `Dynamic WT-9`.
- [ ] **Step 5:** `npm run build:data && npm test` pass; the JSON has 12 entries.
- [ ] **Step 6:** Commit `feat: add validated aircraft data`.

### Task 3: Aircraft screens and navigation

**Files:**
- Create: `src/route.ts`, `src/aircraft/AircraftList.tsx`, `src/aircraft/AircraftDetail.tsx`, a global stylesheet
- Modify: `src/App.tsx`
- Test: `src/route.test.ts`, `src/aircraft/aircraft.test.tsx`

**Interfaces:**
- Consumes: `Aircraft`, `aircraft.json`.
- Produces: `type Route = { screen: 'weather' } | { screen: 'aircraft' } | { screen: 'detail'; registration: string }`; `parseRoute(hash: string): Route` for `#/wetter`, `#/flugzeuge`, `#/flugzeuge/D-EUPS`; anything else is `weather`. Navigation labels `Wetter`, `Flugzeuge`.

- [ ] **Step 1: Write failing tests:** the three hashes and `#/nonsense` parse as above; the list shows 12 aircraft under headings `Motorflugzeuge` (9) and `Ultraleicht` (3); with a folder link in the test data, the detail has a link `Unterlagen` with that `href`, `target="_blank"`, `rel="noopener noreferrer"` and the note `Internetverbindung erforderlich`, or `Anmeldung und Internetverbindung erforderlich` when the host is `lfv-mainz.cloud`; with `documentsUrl: null` it shows `Noch kein Link hinterlegt` and no link; `#/flugzeuge/D-XXXX` shows `Flugzeug nicht gefunden`.
- [ ] **Step 1b (added by owner):** aircraft are ordered by callsign; a `Auswahl` button shows a checkbox per aircraft to choose which ones are listed. All are shown by default. The hidden callsigns are stored on the device (`efb.hidden.v1`), so newly added aircraft appear. If all are hidden, say `Keine Flugzeuge ausgewählt`. Tests: unticking D-EUPS removes it from the list and it stays removed after a reload; the list is in callsign order.
- [ ] **Step 2:** `npm test` fails.
- [ ] **Step 3: Implement.** Hash routing by hand, no router library. Mobile-first layout, touch targets at least 44 px, light and dark from `prefers-color-scheme`. Use the frontend-design skill for the look.
- [ ] **Step 4:** `npm test && npm run typecheck` pass.
- [ ] **Step 5:** Commit `feat: add fleet list and aircraft pages`.

### Task 4: Weather data

**Files:**
- Create: `src/weather/report.ts`, `src/weather/fetchWeather.ts`, `src/weather/cache.ts`
- Test: `src/weather/weather.test.ts`, `src/weather/fixtures/brightsky.json`

**Interfaces:**
- Consumes: `readStored`, `writeStored`.
- Produces:
  - `type Measure = { value: number; station: string; distanceM: number } | null`
  - `type WeatherReport = { observedAt: string; fetchedAt: string; temperatureC: Measure; dewPointC: Measure; windDirectionDeg: Measure; windSpeedKt: Measure; gustKt: Measure; pressureMslHpa: Measure }`
  - `parseBrightSky(json: unknown, fetchedAt: Date): WeatherReport` (throws on a wrong shape)
  - `ageMinutes(r: WeatherReport, now: Date): number`, `isStale(r: WeatherReport, now: Date): boolean`
  - `fetchWeather(fetcher?: typeof fetch, now?: Date): Promise<WeatherReport>`
  - `loadReport(): WeatherReport | null`, `saveReport(r: WeatherReport): void`

Source: `https://api.brightsky.dev/current_weather?lat=49.97&lon=8.15`, 10 s timeout. Fields: `weather.{timestamp, source_id, temperature, dew_point, wind_direction_10, wind_speed_10, wind_gust_speed_10, pressure_msl, fallback_source_ids}` and `sources[].{id, station_name, distance}`. Speeds arrive in km/h. Each value's station is `fallback_source_ids[field] ?? source_id`.

- [ ] **Step 1: Save a real response** with `curl` to the fixture, then pin the tests to a trimmed copy with two sources: `1` = `Mainz-Lerchenberg`, 3955 m (default source); `2` = `Ober-Olm`, 4500 m (fallback for `wind_speed_10`). Temperature 7.4, wind speed 28.4, gust 39.2.
- [ ] **Step 2: Write failing tests**

```ts
it('converts km/h to whole knots', () => {
  expect(report.windSpeedKt?.value).toBe(15);
  expect(report.gustKt?.value).toBe(21);
});
it('names the station each value came from', () => {
  expect(report.temperatureC?.station).toBe('Mainz-Lerchenberg');
  expect(report.windSpeedKt?.station).toBe('Ober-Olm');
});
it('keeps a missing value missing', () =>
  expect(parse(withWeather({ wind_speed_10: null })).windSpeedKt).toBeNull());
it.each([[60, false], [61, true], [-5, false], [-6, true]])(
  'age %i min is stale: %s', (min, stale) =>
    expect(isStale(report, minutesAfterObservation(min))).toBe(stale));
it('rejects an unexpected response', () => expect(() => parse({})).toThrow());
it('ignores a cached report of the wrong shape', () => {
  localStorage.setItem('efb.weather.v1', '{"temperature":3}');
  expect(loadReport()).toBeNull();
});
it('throws on HTTP 500', async () =>
  await expect(fetchWeather(async () => new Response('', { status: 500 }))).rejects.toThrow('500'));
```

- [ ] **Step 3:** `npm test` fails.
- [ ] **Step 4: Implement**, validating both the response and the cache with zod.
- [ ] **Step 5:** `npm test && npm run typecheck` pass.
- [ ] **Step 6:** Commit `feat: read and cache weather near EDFZ`.

### Task 5: Weather screen

**Files:**
- Create: `src/weather/WeatherScreen.tsx`
- Modify: `src/App.tsx`
- Test: `src/weather/WeatherScreen.test.tsx`

**Interfaces:**
- Consumes: everything Task 4 produces.

Shows temperature, dew point, wind direction and speed, gusts, pressure; observation time in UTC and local; age in minutes; station names with distance in km; `Datenquelle: Deutscher Wetterdienst (DWD), via Bright Sky`. Pressure is labelled `Luftdruck (NN, kein amtliches QNH)`. Button `Aktualisieren`. Links `METAR Wiesbaden (ETOU)` and `METAR Frankfurt (EDDF)` to `https://aviationweather.gov/data/metar/?ids=ETOU` and `...=EDDF`.

- [ ] **Step 1: Write failing tests** (fake fetch and clock): a fresh report shows values and no `Veraltet`; a 61-minute-old one shows `Veraltet`; a `null` wind shows `–`; a failed fetch with a cached report keeps it and shows `Keine Verbindung – letzter bekannter Stand`; a failed fetch with no cache shows `Noch keine Wetterdaten. Bitte einmal mit Internetverbindung öffnen.`
- [ ] **Step 2:** `npm test` fails.
- [ ] **Step 3: Implement.** Show the cached report at once, then fetch; refetch when the app becomes visible again; recompute age every minute.
- [ ] **Step 4:** `npm test && npm run typecheck` pass.
- [ ] **Step 5:** Commit `feat: add weather screen`.

### Task 6: Install, offline use and updates

**Files:**
- Create: `src/pwa/updateCheck.ts`, `src/pwa/UpdateBanner.tsx`, icons in `public/`, `playwright.config.ts`, `e2e/offline.spec.ts`
- Modify: `vite.config.ts`, `index.html`, `src/App.tsx`, `package.json` (`e2e` script)
- Test: `src/pwa/updateCheck.test.ts`

**Interfaces:**
- Produces: `checkForUpdate(registration: Pick<ServiceWorkerRegistration, 'update'>, now: Date): Promise<void>`; `lastChecked(): Date | null`.

- [ ] **Step 1: Write failing tests:** a resolving `update` sets `lastChecked()` to `now`; a rejecting one leaves the earlier value and logs a warning.
- [ ] **Step 2: Write the failing e2e test** (Chromium): load, confirm the disclaimer, wait for the service worker to take control, `context.setOffline(true)`, reload, open `#/flugzeuge`, expect `D-EUPS` visible.
- [ ] **Step 3:** `npm test` and `npm run e2e` fail.
- [ ] **Step 4: Implement.** `vite-plugin-pwa` with `registerType: 'prompt'`, name `LFV Mainz EFB`, short name `EFB`, `display: 'standalone'`, `lang: 'de'`, icons 192, 512, maskable and `apple-touch-icon`. No runtime caching of Bright Sky. Check for updates on start and on becoming visible. Banner `Neue Version verfügbar` with button `Neu laden`. Footer shows `Zuletzt auf Updates geprüft: <date time>` or `noch nie`. Draw a simple original icon; do not use a club logo without permission.
- [ ] **Step 5:** Also add e2e smoke tests for WebKit and Chromium with `serviceWorkers: 'block'` and Bright Sky mocked from the fixture: the weather screen shows `Mainz-Lerchenberg`.
- [ ] **Step 6:** `npm test && npm run e2e && npm run build` pass.
- [ ] **Step 7:** Commit `feat: make app installable and offline capable`.

### Task 7: Publish

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md`

Added by owner: the site is `efb.lfv-mainz.cloud` (custom domain, so `BASE_PATH` stays `/`; needs a DNS CNAME to `<account>.github.io` and the domain set in the repository's Pages settings). A dev build at `dev.efb.lfv-mainz.cloud` is wanted: one repository serves only one Pages domain, so propose a second repository `efb-dev` fed from a `dev` branch, with a visible `TESTVERSION` label. Confirm with the owner before creating either.

- [ ] **Step 1: Workflow** on push to `main`: `npm ci`, typecheck, unit tests, e2e, build, deploy with the official GitHub Pages actions. Deploy runs only if the earlier steps pass.
- [ ] **Step 2: README:** run locally, how to change aircraft data (pull request, checked against the source by a second person), the estimates-only rule, install on iPhone (Safari, Teilen, Zum Home-Bildschirm).
- [ ] **Step 3:** `npm run build && npm run e2e` pass. Commit `ci: deploy to GitHub Pages`.
- [ ] **Step 4: Ask the owner before publishing.** Creating the public repository and pushing makes code, data and `docs/` public. Confirm the repository name and account first.
- [ ] **Step 5: Owner checks on a real iPhone:** install to home screen, open once, switch to flight mode, open again; app, fleet and last weather appear.
