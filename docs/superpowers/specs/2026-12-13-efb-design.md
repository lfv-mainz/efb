# LFV Mainz EFB: design

Status: approved by the owner on 2026-12-13.
"Decided" means the project owner chose it. "Proposed" means it is a suggestion they can still change.

## Intent

A small electronic flight bag for pilots of the LFV Mainz, used for routine pre-flight work on their own phone or tablet: take-off distance, landing distance, mass and balance, and current weather at Mainz-Finthen (EDFZ).

The reason behind it (what pilots do today and where it goes wrong) has not been discussed yet.

## Goals

- Installable web app (PWA) on iPhone, iPad, Android and desktop. (Decided: PWA.)
- App, aircraft figures and calculations are cached on the device and work offline. (Decided.)
- One link per aircraft to its documents, usually a folder in the club's Nextcloud but any web link is allowed. (Decided.)

- Aircraft are ordered by callsign, and each pilot chooses which ones to see. (Decided.)
- Published at `efb.lfv-mainz.cloud`; a dev version at `dev.efb.lfv-mainz.cloud` is wanted. (Decided.)

## Non-goals (proposed)

Flight planning, NOTAMs, navigation maps, aircraft booking, accounts or login, storing pilot data on a server.

## Anti-goals (proposed)

- A confident-looking result that is wrong.
- A result computed from data outside what the flight manual covers.
- Old weather or old aircraft data that looks current.

## Constraints

- All data and results are estimates only, not for proper flight planning. The flight manual and official sources stay authoritative. (Decided.)
- The app says this on first start, where the pilot confirms it, and on every result. (Proposed.)
- Hosted on GitHub Pages, unlisted: pages carry `noindex` and the address is given only to members. Anyone with the address can still open the app, and on a free GitHub account the repository and its data are public. (Decided, and accepted by the owner.)
- Nextcloud documents are opened through normal internal links, which require login. No public share links to the club cloud.
- Source documents (flight manuals, weighing reports) are never committed. Local copies go in `docs-private/`, which must be listed in `.gitignore` before the first commit.
- EDFZ has no official METAR that we found. Bright Sky (DWD data) is not an aviation weather report.

## Approaches considered

| Approach | Trade-off | Outcome |
|---|---|---|
| Static app on GitHub Pages, data in the repository, links to Nextcloud | Least to run. Data is public and updating it needs GitHub. | Chosen |
| Separate PWA with a small server part, Nextcloud login, data files in Nextcloud | Members only and editable without GitHub, but a server part to run. | Dropped |
| Nextcloud app serving the PWA | One server and login, but needs custom app installation and upkeep across Nextcloud upgrades. | Dropped |

A native app was also ruled out: it needs store accounts and reviews, and these features need no extra device access.

## Parts

### Aircraft data

All app data (aircraft, runway, document links) is kept as JSON or YAML files in the repository and delivered to the clients with the app. (Decided.) Weather is the exception, as it is fetched live. Proposed: written as YAML, checked against a schema and converted to JSON at build time.

One fleet file lists every aircraft with its registration, type and documents link (decided). Proposed for the calculators: weighing values go in the same file, and performance data goes in one file per type, shared by aircraft of that type. Together each aircraft has:

- registration and type
- empty mass and arm from the latest weighing report, with its date
- loading stations, limits, fuel types and densities
- centre-of-gravity envelope
- take-off and landing performance data and the flight manual's correction factors, with the manual's revision
- its documents link

A missing or implausible value fails the build, so bad data is never published.

### Take-off and landing distance

Inputs: aircraft, mass, pressure altitude (from elevation and QNH), temperature, wind, runway, surface and slope. Output: ground roll and distance over the obstacle, set against the available runway length.

- Method and data from that aircraft's flight manual.
- Corrections such as grass, wet and safety margin are tick boxes. (Decided.) Proposed: the manual's factor is used where it has one, otherwise a published general factor, labelled as such and confirmed by the club. The safety margin is ticked by default. Every result lists what was applied. Slope and wind are entered as values.
- No extrapolation. Inputs outside the manual's range give no result and say why.
- Runway data for EDFZ comes from the official aerodrome publication, stored in a data file with its date.

### Mass and balance

Inputs: loads per station and fuel. Output: take-off and landing mass and centre of gravity, a diagram against the envelope, and a clear out-of-limits warning.

### Weather

- Read directly from the browser from Bright Sky for the EDFZ position.
- Shows station name, distance, observation time, age, and DWD as the source.
- Offline: shows the last report with its age. Old reports are marked as stale.
- A sync button in the calculators fills in temperature, wind and QNH from the latest report; the pilot can always overwrite them. (Decided: sync button for QNH.)
- The filled-in QNH is Bright Sky's sea-level pressure. It is labelled as an approximation for performance calculation only, not an altimeter setting. (Proposed.)
- Links to an official source for METAR/TAF.

### Offline and updates

- The app and data are stored on first visit.
- When online it checks for a new version and asks the pilot to reload.
- Every result shows the date of the aircraft data used. The app shows when it last checked for updates.
- Nextcloud documents are not cached by the app. Pilots who need them offline sync them with the Nextcloud app.

### Calls made after review (proposed)

- Aerodromes: EDFZ is preset. Other fields can be typed in (elevation, runway length and direction, surface, slope), with no aerodrome database. Weather prefill applies to EDFZ only.
- Outdated data: warn and show the data date, but do not block calculation, so offline use keeps working.
- Review of data changes: each change goes through a pull request checked against the source document by a second person.
- No saved or printed record of results in version 1.

## Technical choices (proposed)

TypeScript, React, Vite, `vite-plugin-pwa`. Calculations as pure functions separate from the screens. Vitest, with worked examples from each flight manual as test cases, and Playwright on WebKit and Chromium. Built and deployed by GitHub Actions. German user interface.

## Fleet in version 1

All motor aircraft and ultralights listed on edfz.de (decided), read on 2026-12-13. Gliders are not included (assumed from the two pages given).

- Aquila: D-EQRS and D-EZHS (A211i), D-EUKS and D-EQBK (A211 GX), D-EWER (A210)
- Robin DR 401: D-EUPS
- Cirrus: D-ELHW (SR20 G6), D-EUMZ (SR20 G1)
- Piper PA-28-161 Warrior III: D-ETIK
- Ultralights: D-MMZG and D-MMZH (FK9 Mk VI), D-MMZI (new Dynamic WT-9; D-MMZD has left the fleet, decided)

That is 12 aircraft. Proposed order: the Aquilas first (5 aircraft), then the others type by type.

The public aircraft pages link the FK9 flight manual and mass and balance spreadsheets for the three ultralights. Manuals for the motor aircraft are in the members' cloud (lfv-mainz.cloud).

## Open

Needed before each type's calculator can be planned: its flight manual and latest weighing report, copied into `docs-private/`. The app shell, offline support, updates, weather and Nextcloud links can be planned without them.

## Left to the builder

Screen layout, visual design, project structure, schema details, caching strategy details.
