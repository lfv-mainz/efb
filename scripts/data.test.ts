import { describe, expect, it } from 'vitest';
import { AIRCRAFT_SCHEMA, aircraftFileSchema, parseFleet } from './aircraft-schema';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { parseLoading } from './loading-schema';
import { parsePerformance } from './performance-schema';
import { parseCruise } from './cruise-schema';
import { parseAirport, parseContacts, parseStations } from './pages-schema';
import { parseDistances } from './distances-schema';
import { parseTables } from './tables-schema';
import { parseSpeeds } from './speeds-schema';
import { splitFleet } from './fleet-file';
import { readFleet } from './read-fleet';

// The data files as the build takes them apart; read afresh, because some tests change them.
const file = (name: string) => parse(readFileSync(`data/${name}.yaml`, 'utf8'));
const parts = () => splitFleet(readFleet(), file('airport').runways) as Record<string, any>;

describe('aircraft-schema', () => {
  it("keeps the editors' schema of aircraft.yaml current (npm run build:data writes it)", () => {
    expect(JSON.parse(readFileSync(AIRCRAFT_SCHEMA, 'utf8'))).toEqual(aircraftFileSchema());
  });
  it('checks the flight plan equipment against ICAO', () => {
    const fleetWith = (equipment: unknown) => () => parseFleet([{ ...ok, equipment }]);
    expect(fleetWith({ codes: 'SGY', surveillance: 'EB1' })).not.toThrow();
    expect(fleetWith({ codes: 'SGRY', surveillance: 'S', pbn: 'B2D2S1' })).not.toThrow();
    // Q is no item 10a indicator; B3 no item 10b one.
    expect(fleetWith({ codes: 'SQY', surveillance: 'S' })).toThrow();
    expect(fleetWith({ codes: 'SY', surveillance: 'B3' })).toThrow();
    // R and PBN/ come together.
    expect(fleetWith({ codes: 'SGRY', surveillance: 'S' })).toThrow(/R in the codes/);
    expect(fleetWith({ codes: 'SGY', surveillance: 'S', pbn: 'B2' })).toThrow(/R in the codes/);
  });
  const ok = {
    registration: 'D-EUPS',
    type: 'Robin DR 401',
    category: 'motor',
    documentsUrl: null,
    websiteUrl: null,
    pate: null,
    dataType: 'dr400',
    icaoType: 'DR40',
    weighing: null,
    engine: 'x',
    fuel: 'AVGAS 100LL',
    oil: null,
  };
  const one = (patch: object) => parseFleet([{ ...ok, ...patch }]);

  describe('parseFleet', () => {
    it('accepts a valid aircraft', () => expect(one({})).toEqual([ok]));
    it.each(['https://lfv-mainz.cloud/f/123', 'https://edfz.de/doc.pdf'])('accepts the documents link %s', (url) =>
      expect(one({ documentsUrl: url })[0]?.documentsUrl).toBe(url),
    );
    it.each(['http://edfz.de/doc.pdf', 'javascript:alert(1)', 'https://lfv-mainz.cloud/s/abc'])(
      'rejects the documents link %s',
      (url) => expect(() => one({ documentsUrl: url })).toThrow('D-EUPS'),
    );
    it('rejects a website link that is not https', () =>
      expect(() => one({ websiteUrl: 'http://edfz.de/x' })).toThrow('D-EUPS'));
    it('rejects a phone number as Pate', () => expect(() => one({ pate: 'Ada 0171 1234567' })).toThrow('D-EUPS'));
    it('rejects a bad registration', () => expect(() => one({ registration: 'DEUPS' })).toThrow());
    const weighing = { date: '2022-08-23', emptyMassKg: 525.9, armM: 0.461, maxTakeoffKg: 750 };
    it('accepts weighing values', () => expect(one({ weighing })[0]?.weighing).toEqual(weighing));
    it.each([{ emptyMassKg: 750 }, { emptyMassKg: -1 }, { armM: 358.2 }, { date: '23.08.2022' }])(
      'rejects implausible weighing values %j',
      (patch) => expect(() => one({ weighing: { ...weighing, ...patch } })).toThrow('D-EUPS'),
    );
    it('rejects unknown keys', () => expect(() => one({ emty: 1 })).toThrow());
    it('rejects duplicates', () => expect(() => parseFleet([ok, ok])).toThrow('D-EUPS'));
    it('sorts by registration', () =>
      expect(parseFleet([ok, { ...ok, registration: 'D-ELHW' }]).map((a) => a.registration)).toEqual([
        'D-ELHW',
        'D-EUPS',
      ]));
  });
});

describe('loading-schema', () => {
  const data = parseLoading(parts().loading);
  const of = (id: string) => data.find((p) => p.id === id);

  describe('the loading figures', () => {
    it('takes the same taxi fuel as the cruise figures of the manual', () => {
      const litres = Object.fromEntries(data.map((p) => [p.id, p.taxiL]));
      for (const c of parts().cruise) expect(litres[c.profile]).toBe(c.fuel.taxiL);
      for (const c of parts().cruiseTables)
        if (c.taxiGal) expect(litres[c.profile]).toBeCloseTo(c.taxiGal * 3.785411784, 3);
    });
    it('gives the A211i its smaller usable fuel', () => {
      expect(of('a211i')?.usableFuelL).toBe(97);
      expect(of('a211')?.usableFuelL).toBe(109.6);
    });
    it('rejects reversed limits', () => expect(() => parseLoading([{ ...data[0], cgAftM: 0.1 }])).toThrow());
  });
});

describe('performance-schema', () => {
  const raw = () => parts().performance;

  it('accepts the club data and covers every loading profile', () => {
    const data = parsePerformance(raw());
    expect(data.charts.flatMap((c) => c.profiles).toSorted()).toEqual(['a210', 'a211', 'a211i']);
  });
  it('rejects a row with a missing value', () => {
    const data = raw();
    data.charts[0].takeoff.byMass[0].pop();
    expect(() => parsePerformance(data)).toThrow();
  });
  it('rejects guide lines that are out of order', () => {
    const data = raw();
    data.charts[0].takeoff.headwind.reverse();
    expect(() => parsePerformance(data)).toThrow();
  });
});

describe('cruise-schema', () => {
  const raw = () => parts().cruise;
  const profile = (id: string) => parseCruise(raw()).find((entry) => entry.profile === id)!;
  const rowAt = (id: string, name: string, altitudeFt: number) =>
    profile(id)
      .power.settings.find((s) => s.name === name)!
      .rows.find(([alt]) => alt === altitudeFt);

  it('accepts the club data and covers the three Aquila profiles', () => {
    const loading = parseLoading(parts().loading).map((p) => p.id);
    const covered = parseCruise(raw())
      .map((e) => e.profile)
      .toSorted();
    expect(covered).toEqual(['a210', 'a211', 'a211i']);
    expect(loading).toEqual(expect.arrayContaining(covered));
  });
  it('names the manual page of every data set', () => {
    for (const entry of parseCruise(raw())) {
      const sets = [
        entry.power,
        entry.trueAirspeed,
        entry.densityAltitude,
        entry.climb,
        entry.descent,
        entry.fuel,
        entry.endurance,
      ];
      for (const set of sets) expect(set.page).toMatch(/^5-\d+/);
    }
  });
  // Spot checks typed independently from the tables on page 5-10 (A210) and 5-11 (A211, A211i).
  it.each([
    ['a210', '75 %', 4000, [4000, 2260, 24.3, 21.5]],
    ['a210', '55 %', 12000, [12000, 2260, 18.5, 19.0]],
    ['a211', '65 %', 5000, [5000, 2150, 23.0, 18.05]],
    ['a211', '85 %', 3000, [3000, 2260, 26.0, 22.0]],
    ['a211i', '75 %', 6000, [6000, 5500, 23.5, 24.0, 2260]],
    ['a211i', '55 %', 8000, [8000, 4800, 20.3, 14.5, 2000]],
  ])('has the %s table value for %s at %i ft', (id, name, altitude, row) => {
    expect(rowAt(id, name, altitude)).toEqual(row);
  });
  it('has an endurance curve for every power setting', () => {
    const data = raw();
    delete data[2].endurance.curves['75 %'];
    expect(() => parseCruise(data)).toThrow();
  });
  it('rejects altitudes that are out of order', () => {
    const data = raw();
    data[0].power.settings[0].rows.reverse();
    expect(() => parseCruise(data)).toThrow();
  });
  it('rejects a climb table with a missing value', () => {
    const data = raw();
    data[0].climb.fuelL.pop();
    expect(() => parseCruise(data)).toThrow();
  });
  it('rejects a fuel flow that cannot be right', () => {
    const data = raw();
    data[0].power.settings[0].rows[0][3] = 135;
    expect(() => parseCruise(data)).toThrow();
  });
});

describe('pages-schema', () => {
  const contacts = (name: string) => ({
    emergency: { calls: [], flightPlan: [], codes: [] },
    groups: [{ title: 'Motorflug', stand: '2026-11-01', entries: [{ role: 'Referent', names: [name] }] }],
  });

  describe('parseContacts', () => {
    it('accepts names', () => expect(parseContacts(contacts('Ada Example'))).toEqual(contacts('Ada Example')));
    it.each(['ada@example.org', 'Ada 0171 1234567'])('keeps private contact details out: %s', (name) =>
      expect(() => parseContacts(contacts(name))).toThrow(),
    );
    it('rejects extra fields such as a phone number', () => {
      const data = contacts('Ada Example');
      const entry = { ...data.groups[0]!.entries[0], phone: '1' };
      expect(() => parseContacts({ ...data, groups: [{ ...data.groups[0], entries: [entry] }] })).toThrow();
    });
  });

  it('rejects an airport link that is not https', () =>
    expect(() =>
      parseAirport({
        address: 'x',
        phones: [],
        briefing: [],
        online: [{ title: 't', short: 't', icon: 'map', url: 'http://a.de' }],
      }),
    ).toThrow());

  describe('parseStations', () => {
    it('accepts ICAO codes with a name', () =>
      expect(parseStations([{ id: 'ETOU', name: 'Wiesbaden' }])).toHaveLength(1));
    it.each([[[]], [[{ id: 'etou', name: 'x' }]], [[{ id: 'ETOU&a=1', name: 'x' }]]])('rejects %j', (list) =>
      expect(() => parseStations(list)).toThrow(),
    );
  });

  it('refuses an airport without a number for the emergency page', () =>
    expect(() =>
      parseAirport({
        address: 'x',
        online: [],
        briefing: [],
        phones: [{ label: 'Club', short: 'Club', number: '+49 1' }],
      }),
    ).toThrow('emergency'));

  const airportWith = (url: string) => ({
    address: 'x',
    briefing: [],
    phones: [{ label: 'Verein', short: 'Verein', number: '+49 1', emergency: true }],
    online: [{ title: 't', short: 't', icon: 'map', url }],
    fob: [],
    hours: {
      summer: { open: '08:00', staffedFrom: '10:00', staffedTo: '18:00' },
      winter: { open: '09:00', staffedFrom: '10:00', staffedTo: '16:00' },
      special: [],
    },
  });

  it.each(['https://lfv-mainz.cloud/f/123', 'https://edfz.de/doc.pdf'])('accepts the link %s', (url) =>
    expect(parseAirport(airportWith(url)).online[0]?.url).toBe(url),
  );
  it.each(['javascript:alert(1)', 'https://lfv-mainz.cloud/s/abc', 'https://lfv-mainz.cloud/index.php/s/abc'])(
    'rejects the link %s',
    (url) => expect(() => parseAirport(airportWith(url))).toThrow(),
  );
});

describe('order', () => {
  // Every table is read by interpolating between neighbours, so a swapped line gives wrong numbers.
  const load = (name: string) => parts()[name === 'cruise-tables' ? 'cruiseTables' : name];
  const reversed = <T>(list: T[]) => list.toReversed();

  it('rejects centre of gravity points out of mass order', () => {
    const profile = parseLoading(load('loading')).find((p) => p.id === 'dr400')!;
    const cgForeM = reversed(profile.cgForeM as [number, number][]);
    expect(() => parseLoading([{ ...profile, cgForeM }])).toThrow('order');
  });

  it.each(['table', 'rpm', 'flow'])('rejects %s cruise blocks out of altitude order', (kind) => {
    const entry = load('cruise-tables').find((e: { kind: string }) => e.kind === kind);
    const swapped =
      kind === 'table'
        ? { ...entry, cruise: reversed(entry.cruise) }
        : kind === 'flow'
          ? { ...entry, blocks: reversed(entry.blocks) }
          : {
              ...entry,
              settings: entry.settings.map((s: { blocks: unknown[] }) => ({ ...s, blocks: reversed(s.blocks) })),
            };
    expect(() => parseTables([swapped])).toThrow('order');
  });

  it('rejects distance table masses and wind points out of order', () => {
    const entry = load('distances').find(
      (e: { landing: { masses?: unknown[] } }) => (e.landing.masses?.length ?? 0) > 1,
    );
    const { landing } = entry;
    expect(() => parseDistances([{ ...entry, landing: { ...landing, masses: reversed(landing.masses) } }])).toThrow(
      'order',
    );
    const headwind = [
      [20, 0.8],
      [0, 1],
    ];
    expect(() => parseDistances([{ ...entry, landing: { ...landing, headwind } }])).toThrow('order');
  });

  it('rejects graph axes and distances out of order', () => {
    const data = load('performance');
    expect(() =>
      parsePerformance({
        ...data,
        massesKg: data.massesKg.toSorted((a: number, b: number) => a - b).toSpliced(0, 2, 575, 550),
      }),
    ).toThrow();
    expect(() => parsePerformance({ ...data, tempsC: reversed(data.tempsC) })).toThrow('order');
    const [chart, ...rest] = data.charts;
    const rollAndDistance = chart.takeoff.rollAndDistance.map(([roll]: number[], i: number) => [roll, 1000 - i]);
    const charts = [{ ...chart, takeoff: { ...chart.takeoff, rollAndDistance } }, ...rest];
    expect(() => parsePerformance({ ...data, charts })).toThrow('order');
  });
});

describe('stall speeds', () => {
  const sheets = () => parts().speeds;
  const fk9 = () => sheets().find((s: any) => s.dataTypes.includes('fk9-ft'));

  it('are given for every type with speeds, except the WT9', () => {
    const without = parseSpeeds(sheets()).filter((s) => !s.stall);
    expect(without.flatMap((s) => s.dataTypes)).toEqual(['wt9']);
  });
  it('are for the maximum mass of the aircraft', () => {
    for (const { dataTypes, stall } of parseSpeeds(sheets())) {
      const own = parts().aircraft.filter((a: any) => dataTypes.includes(a.dataType) && a.weighing);
      if (stall) for (const a of own) expect(a.weighing.maxTakeoffKg).toBe(stall.massKg);
    }
  });
  it('refuses a speed that falls as the bank rises', () => {
    const raw = sheets();
    raw.find((s: any) => s.dataTypes.includes('fk9-ft')).stall.rows[0].speeds = [89, 96, 88, 126];
    expect(() => parseSpeeds(raw)).toThrow(/rise with the bank/);
  });
  it('refuses a landing stall speed that is not the Vs0', () => {
    const raw = sheets();
    raw.find((s: any) => s.dataTypes.includes('fk9-ft')).stall.rows.at(-1).speeds = [70, null, null, null];
    expect(() => parseSpeeds(raw)).toThrow(/Vs0/);
    expect(fk9().reference.vs0).toBe(74);
  });
});
