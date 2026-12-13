import { expect, it } from 'vitest';
import { fromAirfield } from './Surroundings';

it('knows glider fields and microlight strips, which have no ICAO code', () => {
  expect(fromAirfield(50.4232, 7.827)).toBe('bei Flugplatz Montabaur'); // gliding
  expect(fromAirfield(49.6556, 8.4738)).toBe('bei Ultraleichtfluggelände Bürstadt');
});

it('still gives the ICAO code where there is one', () => {
  expect(fromAirfield(49.9684, 8.1484)).toBe('bei Flugplatz Mainz-Finthen (EDFZ)');
});
