import { expect, it } from 'vitest';
import { cloudBaseFt } from './cloudBase';

const at = (value: number) => ({ value, station: 's', distanceM: 0 });

it.each([
  [7.5, 5.8, 700],
  [20, 10, 4000],
  [5, 5, 0],
  [5, 5.3, 0],
])('estimates the base for %s and %s', (temperature, dewPoint, feet) =>
  expect(cloudBaseFt(at(temperature), at(dewPoint))).toBe(feet));
it('gives no estimate when a value is missing', () => {
  expect(cloudBaseFt(null, at(5))).toBeNull();
  expect(cloudBaseFt(at(5), null)).toBeNull();
});
