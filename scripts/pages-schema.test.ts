import { describe, expect, it } from 'vitest';
import { parseAirport, parseContacts, parseStations } from './pages-schema';

const contacts = (name: string) => ({
  emergency: { calls: [], flightPlan: [], codes: [] },
  groups: [{ title: 'Motorflug', stand: '2026-11-01',
    entries: [{ role: 'Referent', names: [name] }] }],
});

describe('parseContacts', () => {
  it('accepts names', () => expect(parseContacts(contacts('Ada Example'))).toEqual(contacts('Ada Example')));
  it.each(['ada@example.org', 'Ada 0171 1234567'])(
    'keeps private contact details out: %s', (name) =>
      expect(() => parseContacts(contacts(name))).toThrow());
  it('rejects extra fields such as a phone number', () => {
    const data = contacts('Ada Example');
    const entry = { ...data.groups[0]!.entries[0], phone: '1' };
    expect(() => parseContacts({ ...data, groups: [{ ...data.groups[0], entries: [entry] }] })).toThrow();
  });
});

it('rejects an airport link that is not https', () =>
  expect(() =>
    parseAirport({ address: 'x', phones: [], briefing: [], online: [{ title: 't', short: 't', icon: 'map', url: 'http://a.de' }] }),
  ).toThrow());

describe('parseStations', () => {
  it('accepts ICAO codes with a name', () =>
    expect(parseStations([{ id: 'ETOU', name: 'Wiesbaden' }])).toHaveLength(1));
  it.each([[[]], [[{ id: 'etou', name: 'x' }]], [[{ id: 'ETOU&a=1', name: 'x' }]]])(
    'rejects %j', (list) => expect(() => parseStations(list)).toThrow());
});
