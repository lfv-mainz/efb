import { readdirSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { parse } from 'yaml';

const ROOT = 'data/fleet';
const text = (file: string) => readFileSync(`${ROOT}/${file}`, 'utf8');

/**
 * The folder as one object, for splitFleet. Each type file is read behind shared.yaml, which is how
 * its *names resolve: YAML anchors do not reach from one file into another. With `<<: *name` a type
 * takes a shared block and adds or replaces single values.
 */
export function readFleet() {
  const shared = text('shared.yaml');
  const types = readdirSync(`${ROOT}/types`)
    .filter((file) => file.endsWith('.yaml'))
    .toSorted()
    .map((file) => {
      const { shared: _, ...figures } = parse(`${shared}\n${text(`types/${file}`)}`, { merge: true }) as Record<
        string,
        unknown
      >;
      return [basename(file, '.yaml'), figures];
    });
  return {
    aircraft: parse(text('aircraft.yaml')) as unknown,
    chartAxes: parse(text('chart-axes.yaml')) as unknown,
    types: Object.fromEntries(types) as unknown,
  };
}
