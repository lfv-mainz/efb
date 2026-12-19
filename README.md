# Electronic Flight Bag - LFV Mainz

Installable web app for pilots of LFV Mainz at Mainz-Finthen (EDFZ).

**All data and results are estimates only, not for proper flight planning.**
The flight manual and official sources are authoritative.

## Run locally

    npm install
    npm run dev        # development server
    npm test           # unit tests
    npm run lint       # linter and formatting; npm run format fixes the latter
    npm run e2e        # browser tests (first: npx playwright install chromium webkit)

## Change data

| What | File |
|---|---|
| Aircraft, document links, Paten, weighing and all figures | `data/fleet/` (see its README) |
| Contact names and roles | `data/contacts.yaml` |
| Airport phones, links and runway | `data/airport.yaml` |

In Claude Code, `/update-data` compares the data with edfz.de and the club cloud and updates it
(`.claude/commands/update-data.md`).

Make changes in a pull request. A second person checks them against the source
document before merging. This repository is public: **no private phone numbers,
e-mail addresses, passwords or source documents.** Local copies of documents
belong in `docs-private/`, which is ignored by Git.

The ForeFlight content pack (`npm run build:pack`) is public as well. Besides the
aircraft pages it takes the club's own sheets – pattern sheets (Platzrunde),
factsheets and checklists – from each aircraft's folder in the club cloud
(`scripts/club-documents.ts`). They are fetched at build time and never committed.
Flight manuals, weighing reports and other documents stay out. The login is set as
repository secrets `NEXTCLOUD_USER` and `NEXTCLOUD_TOKEN` (an app password of a user
who can only read); without them the pack is built without these sheets.

## Publish

A push to `main` runs the tests and deploys to GitHub Pages. In the repository
settings set Pages > Source to "GitHub Actions" and the custom domain to
`efb.lfv-mainz.cloud`, with a DNS CNAME record pointing to `lfv-mainz.github.io`. Until then the app is at `lfv-mainz.github.io/efb/`.

## METAR

Stations are listed in `data/metar.yaml`; pilots can hide any of them under Settings.
`.github/workflows/metar.yml` fetches them shortly after each publication, between 06:00 and
20:00 local time in Germany, and replaces the single file on the `metar-data` branch.

GitHub's own schedule runs only a few times a day when it is busy, so an outside cron starts the
workflow at minutes 18, 28 and 58 of every hour from 03 to 19 UTC (the script itself skips the
hours outside the service window):

```sh
curl -fsS -X POST \
  -H "Authorization: Bearer $METAR_TOKEN" -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/lfv-mainz/efb/actions/workflows/metar.yml/dispatches \
  -d '{"ref":"main","inputs":{"always":"false"}}'
```

`METAR_TOKEN` is a fine-grained token for this repository only, with the permission
"Actions: read and write" and nothing else: it can start workflows, not change code. It lives
only in the cron's settings. GitHub's schedule stays as the fallback.
Locally: `npx tsx scripts/fetch-metar.ts public/metar.json --always`.

## Install on iPhone or iPad

Open the address in Safari, tap Share, then "Add to Home Screen". Open it once
with a connection; after that it works offline.

`data/places.yaml` holds airfields, glider fields and microlight strips around Mainz from OpenStreetMap (ODbL), for the emergency page. The page also asks OpenStreetMap's Nominatim for the street address when online.
