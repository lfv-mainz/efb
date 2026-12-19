import { expect, it } from 'vitest';
import { chosen, folderOf, loginFromEnv, packName, sheetFoldersIn } from './club-documents';

it('reads the folder from an internal link of the club cloud only', () => {
  expect(folderOf('https://lfv-mainz.cloud/apps/files/?dir=/Motorflug/Piper%20P28A-161%20-%20D-ETIK')).toBe(
    '/Motorflug/Piper P28A-161 - D-ETIK',
  );
  expect(folderOf('https://example.org/?dir=/Motorflug')).toBeNull();
  expect(folderOf(null)).toBeNull();
});
it('needs both the user and the token', () => {
  expect(loginFromEnv({ NEXTCLOUD_USER: 'efb' })).toBeNull();
  expect(loginFromEnv({ NEXTCLOUD_USER: 'efb', NEXTCLOUD_TOKEN: 'x' })).toEqual({ user: 'efb', token: 'x' });
});
const at = (...names: string[]) =>
  names.map((name) => `/remote.php/dav/files/efb/Motorflug/X/${name.split('/').map(encodeURIComponent).join('/')}`);
const listing = (...hrefs: string[]) =>
  hrefs.map((href) => `<d:response><d:href>${href}</d:href></d:response>`).join('');

it('looks through the sheet folders only, not manuals, documents or pictures', () => {
  const folders = at('', '01 Dokumente/', '02 Handbuecher/', '03 Flugbetrieb/', 'Bordunterlagen/', '04 Bilder/');
  expect(sheetFoldersIn(listing(...folders))).toEqual([folders[3], folders[4]]);
});
it('takes pattern sheets, factsheets and checklists, not manuals, weighing reports or old versions', () => {
  const hrefs = at(
    'Platzrunde PA28.pdf',
    'D-ETIK_Factsheet.PDF',
    'Checkliste.docx',
    'DETIK_P28A_Checkliste alt.pdf',
    'D-EUMZ_SR20_Platzrunde_Druck50Prozent.pdf',
    'D-ELHW_Quick_Reference_Checklist.pdf',
    'Flughandbuch.pdf',
    'Wägebericht.pdf',
  );
  expect(chosen(hrefs)).toEqual([hrefs[0], hrefs[1], hrefs[5]]);
});
it('takes the checklist with its appendices once', () => {
  const merged = at(
    'D-EWER Checkliste.pdf',
    'D-EWER Checkliste Anhang Notverfahren.pdf',
    'D-EWER Checkliste mit Anhaengen.pdf',
  );
  expect(chosen(merged)).toEqual([merged[2]]);
  const apart = at('D-EUPS_Checkliste neu.pdf', 'D-EUPS_Checkliste_Anhang Notverfahren.pdf');
  expect(chosen(apart)).toEqual(apart);
});
it('names the sheets for ForeFlight under the airport and the aircraft', () => {
  expect(packName('EDFZ', 'D-ETIK', '/x/Platzrunde%20PA28%3A%20Rev%201.pdf')).toBe(
    'EDFZ_D-ETIK Platzrunde PA28- Rev 1.PDF',
  );
  expect(packName('EDFZ', 'D-ELHW', '/x/D-ELHW_Quick_Reference_Checklist.pdf')).toBe(
    'EDFZ_D-ELHW Quick Reference Checklist.PDF',
  );
  expect(packName('EDFZ', 'D-ETIK', '/x/DETIK_P28A_Checkliste%20Neu.pdf')).toBe('EDFZ_D-ETIK P28A Checkliste Neu.PDF');
});
