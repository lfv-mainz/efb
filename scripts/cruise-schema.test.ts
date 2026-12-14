import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parse } from 'yaml';
import { parseCruise } from './cruise-schema';
import { parseLoading } from './loading-schema';

const read = (file: string) => parse(readFileSync(file, 'utf8'));
const raw = () => read('data/cruise.yaml');
const profile = (id: string) => parseCruise(raw()).find((entry) => entry.profile === id)!;
const rowAt = (id: string, name: string, altitudeFt: number) =>
  profile(id)
    .power.settings.find((s) => s.name === name)!
    .rows.find(([alt]) => alt === altitudeFt);

it('accepts the club data and covers the three Aquila profiles', () => {
  const loading = parseLoading(read('data/loading.yaml')).map((p) => p.id);
  const covered = parseCruise(raw()).map((e) => e.profile).toSorted();
  expect(covered).toEqual(['a210', 'a211', 'a211i']);
  expect(loading).toEqual(expect.arrayContaining(covered));
});
it('names the manual page of every data set', () => {
  for (const entry of parseCruise(raw())) {
    const sets = [entry.power, entry.trueAirspeed, entry.densityAltitude, entry.climb, entry.descent, entry.fuel, entry.endurance];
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
