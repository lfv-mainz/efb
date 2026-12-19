/**
 * Builds the ForeFlight content pack from the built app: the aircraft page of every aircraft,
 * printed as a PDF, with a manifest that expires three months after the build.
 * Run after `vite build`: npx tsx scripts/build-contentpack.ts
 *
 * Format: https://foreflight.com/support/content-packs/ — PDFs in `byop` named
 * `<airport>_<name>.PDF` show up under that airport's procedures, here EDFZ, in "Other".
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { parse } from 'yaml';
import { folderOf, loginFromEnv, packName, sheetsOf } from './club-documents';

const PACK_NAME = 'LFV Mainz';
const AIRPORT = 'EDFZ';
const VALID_MONTHS = 3;
const OUT = join('dist', 'foreflight');

/** ForeFlight's date form, YYYYMMDDThh:mm:ssZ, in UTC. */
const stamp = (date: Date) => `${date.toISOString().slice(0, 19).replaceAll('-', '')}Z`;

/** Pages in a PDF as Chromium writes it: one /Type /Page object each. */
export const pagesIn = (pdf: Buffer) => pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g)?.length ?? 0;

export function manifest(built: Date) {
  const expires = new Date(built);
  expires.setUTCMonth(expires.getUTCMonth() + VALID_MONTHS);
  return {
    name: PACK_NAME,
    abbreviation: 'LFV-MZ',
    // The build day as a number, so that a newer pack always has the higher version.
    version: Number(built.toISOString().slice(0, 10).replaceAll('-', '')),
    organizationName: 'Luftfahrtverein Mainz',
    effectiveDate: stamp(built),
    expirationDate: stamp(expires),
  };
}

// Slashes and other path characters must not end up in a file name.
export const fileName = (registration: string, type: string) =>
  `${AIRPORT}_${registration} ${type}`.replace(/[\\/:*?"<>|]/g, '-') + '.PDF';

async function main() {
  const built = new Date();
  const fleet = parse(readFileSync('data/fleet/aircraft.yaml', 'utf8')) as {
    registration: string;
    type: string;
    documentsUrl?: string | null;
  }[];
  const root = mkdtempSync(join(tmpdir(), 'contentpack-'));
  const pack = join(root, PACK_NAME);
  mkdirSync(join(pack, 'byop'), { recursive: true });
  writeFileSync(join(pack, 'manifest.json'), `${JSON.stringify(manifest(built), null, 2)}\n`);

  const server = await preview({ preview: { port: 0, open: false }, logLevel: 'warn' });
  const browser = await chromium.launch();
  try {
    const base = server.resolvedUrls!.local[0]!;
    const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 560, height: 794 } });
    await page.goto(base);
    await page.getByRole('button', { name: 'Verstanden' }).click();
    for (const { registration, type } of fleet) {
      await page.goto(`${base}#/steckbrief/${registration}`);
      await page.locator('.facts').waitFor();
      const pdf = await page.pdf({
        path: join(pack, 'byop', fileName(registration, type)),
        // A5 from the print styles, like the club's factsheets.
        preferCSSPageSize: true,
        printBackground: true,
      });
      // Each page says "Seite x / y"; a page that runs over would make that wrong.
      const planned = await page.locator('.page-line').count();
      if (pagesIn(pdf) !== planned) {
        throw new Error(`${registration}: ${pagesIn(pdf)} pages printed, ${planned} planned; a page runs over`);
      }
      console.log(`Printed ${registration}`);
    }
  } finally {
    await browser.close();
    await new Promise<void>((done) => server.httpServer.close(() => done()));
  }

  // The club's own sheets from the cloud, next to the printed pages.
  const login = loginFromEnv();
  if (login) {
    for (const { registration, documentsUrl } of fleet) {
      const folder = folderOf(documentsUrl);
      if (!folder) continue;
      for (const { href, contents } of await sheetsOf(login, folder)) {
        const name = packName(AIRPORT, registration, href);
        writeFileSync(join(pack, 'byop', name), contents);
        console.log(`Added ${name}`);
      }
    }
  } else {
    console.log('No NEXTCLOUD_USER / NEXTCLOUD_TOKEN: the pack has no club sheets from the cloud');
  }

  mkdirSync(OUT, { recursive: true });
  const zip = join(process.cwd(), OUT, 'lfv-mainz.zip');
  rmSync(zip, { force: true });
  // One folder in the zip, named like the pack, as ForeFlight's guide builds it.
  execFileSync('zip', ['-r', '-X', '-q', zip, PACK_NAME], { cwd: root });
  rmSync(root, { recursive: true, force: true });
  console.log(`Wrote ${zip}, valid until ${manifest(built).expirationDate}`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
