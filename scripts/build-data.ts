import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { parseFleet } from './aircraft-schema';
import { parseLoading } from './loading-schema';
import { parsePerformance } from './performance-schema';
import { parsePlaces } from './places-schema';
import { parseAirport, parseContacts, parseStations } from './pages-schema';

const FILES = [
  { source: 'data/fleet.yaml', target: 'aircraft', parser: parseFleet },
  { source: 'data/contacts.yaml', target: 'contacts', parser: parseContacts },
  { source: 'data/airport.yaml', target: 'airport', parser: parseAirport },
  { source: 'data/metar.yaml', target: 'stations', parser: parseStations },
  { source: 'data/loading.yaml', target: 'loading', parser: parseLoading },
  { source: 'data/places.yaml', target: 'places', parser: parsePlaces },
  { source: 'data/performance.yaml', target: 'performance', parser: parsePerformance },
];

mkdirSync('src/generated', { recursive: true });
for (const { source, target, parser } of FILES) {
  const data = parser(parse(readFileSync(source, 'utf8')));
  writeFileSync(`src/generated/${target}.json`, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`Wrote ${target} from ${source}`);
}
