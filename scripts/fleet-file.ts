import { z } from 'zod';

// data/fleet/ holds the aircraft and, per data type, everything that is read for it. This takes
// it apart again into the lists the schemas check and the app reads.

const section = z.record(z.string(), z.unknown()).optional();

const typeData = z
  .strictObject({
    loading: section,
    // Take-off and landing: graphs read from the manual's drawings, or its tables and factors.
    graphs: section,
    distances: section,
    // Cruise: the Aquilas' graphs and tables, or plain tables.
    cruise: section,
    cruiseTable: section,
    speeds: section,
  })
  .refine((t) => !(t.graphs && t.distances), 'give graphs or distances, not both')
  .refine((t) => !(t.cruise && t.cruiseTable), 'give cruise or cruiseTable, not both');

const fleetFile = z.strictObject({
  aircraft: z.array(z.looseObject({ registration: z.string(), dataType: z.string() })),
  chartAxes: z.record(z.string(), z.unknown()),
  types: z.record(z.string(), typeData),
});

type FleetFile = z.infer<typeof fleetFile>;

/** A typo in a data type would silently hide pages for an aircraft, so it fails the build. */
function checkTypes({ aircraft, types }: FleetFile): void {
  const unknown = aircraft.find((a) => !(a.dataType in types));
  if (unknown) throw new Error(`${unknown.registration}: there is no data type ${unknown.dataType}`);
  const unused = Object.keys(types).find((name) => !aircraft.some((a) => a.dataType === name));
  if (unused) throw new Error(`No aircraft has the data type ${unused}`);
}

/** One section of every type that has it; types with the same figures share an entry. */
function shared(types: FleetFile['types'], key: keyof z.infer<typeof typeData>) {
  const found = new Map<string, { names: string[]; value: Record<string, unknown> }>();
  for (const [name, data] of Object.entries(types)) {
    const value = data[key];
    if (!value) continue;
    const same = JSON.stringify(value);
    const names = [...(found.get(same)?.names ?? []), name];
    found.set(same, { names, value });
  }
  return [...found.values()];
}

export function splitFleet(raw: unknown, runways: unknown) {
  const file = fleetFile.parse(raw);
  checkTypes(file);
  const { types } = file;
  const single = (key: 'loading' | 'cruise' | 'cruiseTable', nameKey: 'id' | 'profile') =>
    Object.entries(types).flatMap(([name, data]) => (data[key] ? [{ [nameKey]: name, ...data[key] }] : []));
  return {
    aircraft: file.aircraft,
    loading: single('loading', 'id'),
    cruise: single('cruise', 'profile'),
    cruiseTables: single('cruiseTable', 'profile'),
    speeds: shared(types, 'speeds').map(({ names, value }) => ({ dataTypes: names, ...value })),
    distances: shared(types, 'distances').map(({ names, value }) => ({ profiles: names, ...value })),
    performance: {
      ...file.chartAxes,
      charts: shared(types, 'graphs').map(({ names, value }) => ({ profiles: names, ...value })),
      runways,
    },
  };
}
