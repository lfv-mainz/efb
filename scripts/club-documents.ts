/**
 * The club's own sheets for the ForeFlight content pack, fetched from the club cloud at build time:
 * pattern sheets (Platzrunde), factsheets and checklists from each aircraft's documents folder and
 * its sheet folders ("03 Flugbetrieb", "01 Checkliste", "05 Platzrunde", "Bordunterlagen").
 * They are never stored in the repository; the pack built from them is public, though.
 *
 * Needs NEXTCLOUD_USER and NEXTCLOUD_TOKEN (an app password, Settings → Security in the cloud,
 * ideally of a user who can only read). Without them the pack is built without these sheets.
 */
import { basename } from 'node:path';

const CLOUD = 'https://lfv-mainz.cloud';

/** Which files go into the pack: the club's own sheets, not manuals or weighing reports. */
export const WANTED = /platzrunde|factsheet|checklist/i;
/** Old versions and copies for printing stay out. */
const OUTDATED = /(^|[\s_-])alt([\s_.-]|$)|altfassung|druck\s*\d+\s*prozent/i;
/** The subfolders the sheets are kept in; manuals, documents and pictures are not looked through. */
const SHEET_FOLDERS = /flugbetrieb|checkliste|platzrunde|bordunterlagen/i;
const MERGED = /mit\s*anh(ae|ä)ngen/i;

export interface Login {
  user: string;
  token: string;
}

export function loginFromEnv(env: NodeJS.ProcessEnv = process.env): Login | null {
  const user = env.NEXTCLOUD_USER?.trim();
  const token = env.NEXTCLOUD_TOKEN?.trim();
  return user && token ? { user, token } : null;
}

/** The folder of an "apps/files/?dir=…" link of the club cloud, or null for any other link. */
export function folderOf(documentsUrl: string | null | undefined): string | null {
  if (!documentsUrl || !URL.canParse(documentsUrl)) return null;
  const url = new URL(documentsUrl);
  if (url.origin !== CLOUD) return null;
  return url.searchParams.get('dir');
}

const davRoot = (login: Login) => `/remote.php/dav/files/${encodeURIComponent(login.user)}`;
const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

const nameOf = (href: string) => decodeURIComponent(basename(href));
const hrefsIn = (listing: string) => [...listing.matchAll(/<d:href>([^<]+)<\/d:href>/g)].map((match) => match[1]!);

/** The subfolders of a WebDAV listing worth looking through; the first entry is the folder itself. */
export function sheetFoldersIn(listing: string): string[] {
  return hrefsIn(listing)
    .slice(1)
    .filter((href) => href.endsWith('/') && SHEET_FOLDERS.test(nameOf(href)));
}

/**
 * The sheets of an aircraft that go into the pack, from all the PDFs found. Checklists come once:
 * where there is a version "mit Anhängen", only that one, else the checklist with its appendices.
 */
export function chosen(hrefs: string[]): string[] {
  const current = hrefs.filter((href) => {
    const name = nameOf(href);
    return /\.pdf$/i.test(name) && WANTED.test(name) && !OUTDATED.test(name);
  });
  const isChecklist = (href: string) => /checklist/i.test(nameOf(href));
  const merged = current.filter((href) => isChecklist(href) && MERGED.test(nameOf(href)));
  if (merged.length === 0) return current;
  return current.filter((href) => !isChecklist(href) || merged.includes(href));
}

/** The PDFs a WebDAV listing names, as paths below the server. */
export function pdfsIn(listing: string): string[] {
  return hrefsIn(listing).filter((href) => /\.pdf$/i.test(href));
}

/** The name a sheet gets in the pack: airport, registration, then its own name without the extension. */
export function packName(airport: string, registration: string, href: string) {
  // The registration leads, so that ForeFlight sorts by aircraft; where the sheet's own name has it too, once.
  const bare = registration.replace('-', '-?');
  const own = decodeURIComponent(basename(href))
    .replace(/\.pdf$/i, '')
    .replace(new RegExp(bare, 'gi'), '')
    .replaceAll('_', ' ')
    .replaceAll(/\s+/g, ' ')
    .trim();
  return `${airport}_${registration} ${own}`.replace(/[\\/:*?"<>|]/g, '-') + '.PDF';
}

async function call(login: Login, path: string, init: RequestInit = {}) {
  const response = await fetch(`${CLOUD}${path}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Basic ${Buffer.from(`${login.user}:${login.token}`).toString('base64')}`,
    },
  });
  // A wrong login must stop the build; an empty pack would look as if all were well.
  if (response.status === 401) throw new Error('Club cloud: login refused (NEXTCLOUD_USER / NEXTCLOUD_TOKEN)');
  return response;
}

/** One folder's listing, or null where it is missing. Nextcloud lists one level at a time. */
async function listing(login: Login, path: string): Promise<string | null> {
  const response = await call(login, path, { method: 'PROPFIND', headers: { Depth: '1' } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Club cloud: listing ${decodeURIComponent(path)} failed with ${response.status}`);
  return response.text();
}

/** The PDFs of a folder and of its sheet folders, however deep. */
async function pdfsBelow(login: Login, path: string, text: string): Promise<string[]> {
  const deeper = await Promise.all(
    sheetFoldersIn(text).map(async (folder) => {
      const inner = await listing(login, folder);
      return inner === null ? [] : pdfsBelow(login, folder, inner);
    }),
  );
  return [...pdfsIn(text), ...deeper.flat()];
}

/** The chosen sheets of one aircraft folder, as path and contents; none where the folder is missing. */
export async function sheetsOf(login: Login, folder: string) {
  const top = `${davRoot(login)}${encodePath(folder)}/`;
  const text = await listing(login, top);
  if (text === null) {
    console.warn(`Club cloud: no folder ${folder}`);
    return [];
  }
  const sheets = [];
  for (const href of chosen(await pdfsBelow(login, top, text))) {
    const file = await call(login, href);
    if (!file.ok) throw new Error(`Club cloud: ${href} failed with ${file.status}`);
    sheets.push({ href, contents: Buffer.from(await file.arrayBuffer()) });
  }
  return sheets;
}
