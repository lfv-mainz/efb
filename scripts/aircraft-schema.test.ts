import { describe, expect, it } from 'vitest';
import { parseFleet } from './aircraft-schema';

const ok = { registration: 'D-EUPS', type: 'Robin DR 401', category: 'motor', documentsUrl: null, websiteUrl: null, pate: null, weighing: null };
const one = (patch: object) => parseFleet([{ ...ok, ...patch }]);

describe('parseFleet', () => {
  it('accepts a valid aircraft without a link', () => expect(one({})).toEqual([ok]));
  it.each(['https://lfv-mainz.cloud/f/123', 'https://edfz.de/doc.pdf'])('accepts %s', (documentsUrl) =>
    expect(one({ documentsUrl })[0]?.documentsUrl).toBe(documentsUrl));
  it.each([
    'http://edfz.de/doc.pdf',
    'javascript:alert(1)',
    'https://lfv-mainz.cloud/s/abc',
    'https://lfv-mainz.cloud/index.php/s/abc',
  ])('rejects %s', (documentsUrl) => expect(() => one({ documentsUrl })).toThrow('D-EUPS'));
  it('rejects a website link that is not https', () =>
    expect(() => one({ websiteUrl: 'http://edfz.de/x' })).toThrow('D-EUPS'));
  it('rejects a bad registration', () => expect(() => one({ registration: 'DEUPS' })).toThrow());
  it('rejects a phone number as Pate', () => expect(() => one({ pate: 'Ada 0171 1234567' })).toThrow());
  const weighing = { date: '2022-08-23', emptyMassKg: 525.9, armM: 0.461, maxTakeoffKg: 750 };
  it('accepts weighing values', () => expect(one({ weighing })[0]?.weighing).toEqual(weighing));
  it.each([
    { emptyMassKg: 750 },
    { emptyMassKg: -1 },
    { armM: 358.2 },
    { date: '23.08.2022' },
  ])('rejects implausible weighing values %j', (patch) =>
    expect(() => one({ weighing: { ...weighing, ...patch } })).toThrow('D-EUPS'));
  it('rejects unknown keys', () => expect(() => one({ emty: 1 })).toThrow());
  it('rejects duplicates', () => expect(() => parseFleet([ok, ok])).toThrow('D-EUPS'));
  it('sorts by registration', () =>
    expect(parseFleet([ok, { ...ok, registration: 'D-ELHW' }]).map((a) => a.registration)).toEqual([
      'D-ELHW',
      'D-EUPS',
    ]));
});
