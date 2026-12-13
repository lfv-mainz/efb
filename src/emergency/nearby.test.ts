import { expect, it } from 'vitest';
import { nearest } from './nearby';

const airfields = [
  { name: 'A', icao: 'EDAA', lat: 50.0, lon: 8.0 },
  { name: 'B', icao: 'EDBB', lat: 50.3, lon: 8.0 },
];

it('finds the nearest airfield, with distance and direction as seen from it', () => {
  const near = nearest({ latitude: 50.02, longitude: 8.0 }, airfields);
  expect(near.name).toBe('A');
  expect(near.km).toBeCloseTo(2.22, 1);
  expect(near.direction).toBe(0);
  expect(nearest({ latitude: 50.0, longitude: 8.03 }, airfields).direction).toBe(2); // east of it
});
