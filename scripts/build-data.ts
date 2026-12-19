import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { AIRCRAFT_SCHEMA, aircraftFileSchema, parseFleet } from './aircraft-schema';
import { parseCruise } from './cruise-schema';
import { parseDistances } from './distances-schema';
import { parseLoading } from './loading-schema';
import { parseAirport, parseContacts, parseStations } from './pages-schema';
import { parsePerformance } from './performance-schema';
import { parsePlaces } from './places-schema';
import { readFleet } from './read-fleet';
import { splitFleet } from './fleet-file';
import { parseSpeeds } from './speeds-schema';
import { parseTables } from './tables-schema';

const read = (name: string): unknown => parse(readFileSync(`data/${name}.yaml`, 'utf8'));

// The runways are the airfield's, but the distance calculation reads them with the graphs.
const { runways, ...airportData } = read('airport') as Record<string, unknown>;
const parts = splitFleet(readFleet(), runways);

const targets = {
  aircraft: parseFleet(parts.aircraft),
  contacts: parseContacts(read('contacts')),
  airport: parseAirport(airportData),
  stations: parseStations(read('metar')),
  loading: parseLoading(parts.loading),
  places: parsePlaces(read('places')),
  performance: parsePerformance(parts.performance),
  cruise: parseCruise(parts.cruise),
  speeds: parseSpeeds(parts.speeds),
  distances: parseDistances(parts.distances),
  'cruise-tables': parseTables(parts.cruiseTables),
};

mkdirSync('src/generated', { recursive: true });
for (const [name, data] of Object.entries(targets)) {
  writeFileSync(`src/generated/${name}.json`, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`Wrote ${name}`);
}

// For editors: checks aircraft.yaml while typing (VS Code with the YAML extension).
writeFileSync(AIRCRAFT_SCHEMA, `${JSON.stringify(aircraftFileSchema(), null, 2)}\n`);
console.log(`Wrote ${AIRCRAFT_SCHEMA}`);
