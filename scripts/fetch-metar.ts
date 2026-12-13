// Usage: tsx scripts/fetch-metar.ts <output file> [--always]
import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { inServiceHours, sourceFor, toMetarFile } from './metar';
import { parseStations } from './pages-schema';

const [target, flag] = process.argv.slice(2);
if (!target) throw new Error('Usage: fetch-metar.ts <output file> [--always]');

const now = new Date();
if (flag !== '--always' && !inServiceHours(now)) {
  console.log('Outside 06:00-20:00 German time, nothing to do');
} else {
  const ids = parseStations(parse(readFileSync('data/metar.yaml', 'utf8'))).map((s) => s.id);
  const response = await fetch(sourceFor(ids), { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`METAR request failed with HTTP ${response.status}`);
  writeFileSync(target, `${JSON.stringify(toMetarFile(await response.json(), now, ids))}\n`);
  console.log(`Wrote ${target}`);
}
