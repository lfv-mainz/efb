import { expect, it } from 'vitest';
import { fileName, manifest, pagesIn } from './build-contentpack';

it('expires three months after the build, in the date form ForeFlight reads', () => {
  const m = manifest(new Date('2026-12-19T09:47:14Z'));
  expect(m.effectiveDate).toBe('20261219T09:47:14Z');
  expect(m.expirationDate).toBe('20270319T09:47:14Z');
  expect(m.version).toBe(20261219);
});
it('gives a newer pack a higher version', () => {
  expect(manifest(new Date('2027-01-02T00:00:00Z')).version).toBeGreaterThan(
    manifest(new Date('2026-12-31T23:00:00Z')).version,
  );
});
it('names each sheet so that ForeFlight files it under EDFZ', () => {
  expect(fileName('D-ELHW', 'Cirrus SR20 G6')).toBe('EDFZ_D-ELHW Cirrus SR20 G6.PDF');
  expect(fileName('D-EXXX', 'A/B: C')).toBe('EDFZ_D-EXXX A-B- C.PDF');
});

it('counts the pages of a PDF, not its page tree', () => {
  const pdf = Buffer.from('<< /Type /Pages /Count 2 >> << /Type /Page >> << /Type /Page /Parent 1 0 R >>', 'latin1');
  expect(pagesIn(pdf)).toBe(2);
});
