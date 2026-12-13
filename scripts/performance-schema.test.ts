import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parse } from 'yaml';
import { parsePerformance } from './performance-schema';

const raw = () => parse(readFileSync('data/performance.yaml', 'utf8'));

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
