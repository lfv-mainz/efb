import { expect, it } from 'vitest';
import { distancesFor, type Kind, type Surface } from './models';

const PAVED: Surface = { grass: false, wet: false, safety: false };
const at = (
  profile: string,
  kind: Kind,
  pressureAltitudeFt: number,
  tempC: number,
  massKg: number,
  headwindKt = 0,
  surface = PAVED,
) => distancesFor(profile)!.distance(kind, { pressureAltitudeFt, tempC, massKg, headwindKt }, surface);
const metres = (roll: number, distance: number) => ({
  rollM: Math.ceil(roll),
  distanceM: Math.ceil(distance),
  plain: null,
});
const ft = (roll: number, total: number) => metres(roll * 0.3048, total * 0.3048);

it.each([
  ['sr20g1', 'takeoff', 0, 0, 1361, 1287, 1848], // p. 5-13
  ['sr20g1', 'takeoff', 4000, 20, 1134, 1380, 2010], // p. 5-14
  ['sr20g1', 'landing', 2000, 10, 1315, 1072, 2116], // p. 5-28
  ['sr20g6', 'takeoff', 0, 50, 1179, 1305, 1967], // p. 5-21
  ['sr20g6', 'landing', 0, 0, 1429, 809, 0], // p. 5-37, roll only
] as const)('%s %s at %i ft, %i °C', (profile, kind, altitude, temp, mass, roll, total) => {
  const found = at(profile, kind, altitude, temp, mass);
  expect(found).toMatchObject({ rollM: Math.ceil(roll * 0.3048) });
  if (total) expect(found).toEqual(ft(roll, total));
});
it('reads between masses, and takes the lighter table for anything below it', () => {
  expect(at('sr20g1', 'takeoff', 0, 0, (1134 + 1361) / 2)).toEqual(ft((813 + 1287) / 2, (1212 + 1848) / 2));
  expect(at('sr20g1', 'takeoff', 0, 0, 1000)).toEqual(ft(813, 1212));
});
it('gives nothing for blank cells, too much mass or too much heat', () => {
  expect(at('sr20g1', 'takeoff', 10000, 20, 1134)).toHaveProperty('outside');
  expect(at('sr20g1', 'takeoff', 0, 45, 1134)).toHaveProperty('outside');
  expect(at('sr20g1', 'landing', 0, 20, 1400)).toHaveProperty('outside');
});
it('takes the wind, grass and wet supplements from the Cirrus pages', () => {
  expect(at('sr20g1', 'takeoff', 0, 0, 1361, 12)).toEqual(ft(1287 * 0.9, 1848 * 0.9));
  expect(at('sr20g1', 'takeoff', 0, 0, 1361, -4)).toEqual(ft(1287 * 1.2, 1848 * 1.2));
  expect(at('sr20g1', 'takeoff', 0, 0, 1361, -11)).toHaveProperty('outside');
  // "Add 20 % to ground roll": the extra roll is added to the total as well.
  expect(at('sr20g1', 'takeoff', 0, 0, 1361, 0, { ...PAVED, grass: true })).toEqual(ft(1287 * 1.2, 1848 + 1287 * 0.2));
});
it('adds the safety supplement and keeps the value without it', () => {
  const found = at('sr20g1', 'takeoff', 0, 0, 1361, 0, { ...PAVED, safety: true });
  expect(found).toMatchObject({
    distanceM: Math.ceil(1848 * 0.3048 * 1.33),
    plain: { distanceM: Math.ceil(1848 * 0.3048) },
  });
});
it('FK9: corrects the sea level figures for altitude, heat and wet grass (p. 5-2, 5-3)', () => {
  expect(at('fk9-wt', 'takeoff', 0, 15, 600)).toEqual(metres(153, 375));
  // 1000 ft: +10 %; 10 °C above standard there: +10 %.
  expect(at('fk9-wt', 'takeoff', 1000, 23, 600)).toEqual(metres(153 * 1.1 * 1.1, 375 * 1.1 * 1.1));
  expect(at('fk9-ft', 'landing', 0, 15, 472.5, 0, { ...PAVED, grass: true, wet: true })).toEqual(
    metres(98 * 1.15, 263 * 1.15),
  );
  // Colder than standard earns nothing; the manual names no tailwind figure.
  expect(at('fk9-wt', 'takeoff', 0, -5, 600)).toEqual(metres(153, 375));
  expect(at('fk9-wt', 'takeoff', 0, 15, 600, -3)).toHaveProperty('outside');
});
it('DR400: reads take-off from supplement E-614, p. 4, concrete and grass', () => {
  expect(at('dr400', 'takeoff', 0, 15, 1100)).toEqual(metres(278, 465));
  expect(at('dr400', 'takeoff', 4000, 27, 900)).toEqual(metres(265, 446));
  expect(at('dr400', 'takeoff', 8000, 19, 1100)).toEqual(metres(574, 976));
  // Grass has its own columns in the supplement, so no percentage is added.
  expect(at('dr400', 'takeoff', 0, 15, 1100, 0, { ...PAVED, grass: true })).toEqual(metres(379, 553));
  // Wind as the flight manual counts it, p. 5-4.
  expect(at('dr400', 'takeoff', 0, 15, 1100, 10)).toEqual(metres(278 * 0.85, 465 * 0.85));
  expect(at('dr400', 'takeoff', 0, 15, 1101)).toHaveProperty('outside');
});
it('DR400: has the landing table, by difference from standard temperature (p. 5-10)', () => {
  expect(at('dr400', 'landing', 0, 15, 1045)).toEqual(metres(250, 530));
  expect(at('dr400', 'landing', 4000, 27, 845)).toEqual(metres(240, 520));
  expect(at('dr400', 'landing', 0, 15, 1045, 10)).toEqual(metres(250 * 0.85, 530 * 0.85));
});
it('PA-28: reads the manual’s worked examples from its graphs, no shorter than printed (p. 5-3)', () => {
  const takeoff = at('pa28-161', 'takeoff', 1500, 27, 1051) as { rollM: number; distanceM: number };
  const landing = at('pa28-161', 'landing', 2500, 24, 988) as { rollM: number; distanceM: number };
  // Take-off is printed with 15 kt headwind, which is not credited here; the landing without wind.
  for (const [found, printed] of [
    [takeoff.rollM, 350],
    [takeoff.distanceM, 640],
    [landing.rollM, 191],
    [landing.distanceM, 337],
  ]) {
    expect(found).toBeGreaterThanOrEqual(printed!);
  }
  expect(takeoff.distanceM).toBeLessThan(800);
  expect(landing.distanceM).toBeLessThan(365);
});
it('PA-28: reads colder than 0 °C at 0 °C and stops above 4000 ft', () => {
  expect(at('pa28-161', 'takeoff', 0, -15, 1000)).toEqual(at('pa28-161', 'takeoff', 0, 0, 1000));
  expect(at('pa28-161', 'takeoff', 4500, 10, 1000)).toHaveProperty('outside');
});
it('PA-28: earns nothing for headwind, pays for tailwind up to 5 kt', () => {
  expect(at('pa28-161', 'landing', 0, 10, 1000, 10)).toEqual(at('pa28-161', 'landing', 0, 10, 1000));
  const still = at('pa28-161', 'takeoff', 0, 10, 1000) as { distanceM: number };
  const behind = at('pa28-161', 'takeoff', 0, 10, 1000, -4) as { distanceM: number };
  expect(behind.distanceM).toBeGreaterThanOrEqual(still.distanceM * 1.29);
  expect(at('pa28-161', 'takeoff', 0, 10, 1000, -6)).toHaveProperty('outside');
  expect(distancesFor('pa28-161')!.crosswindLimitKt).toBe(17);
});
it('PA-28: says the figures are measured from graphs and the surface supplements are not the manual’s', () => {
  expect(distancesFor('pa28-161')!.note()).toMatch(/Diagramm.*Gegenwind wird nicht angerechnet.*Gras/s);
  expect(distancesFor('pa28-161')!.note()).not.toContain('Wind und Piste von dort');
  expect(distancesFor('sr20g1')!.note()).toContain('Wind und Piste von dort');
});
it('WT9: has its own grass table and tailwind rule (p. 5-5, 5-17)', () => {
  expect(at('wt9', 'takeoff', 0, 15, 600)).toEqual(metres(136, 263));
  expect(at('wt9', 'takeoff', 0, 15, 600, 0, { ...PAVED, grass: true })).toEqual(metres(153, 285));
  expect(at('wt9', 'landing', 0, 15, 600)).toEqual(metres(123, 414));
  expect(at('wt9', 'landing', 0, 15, 600, 0, { ...PAVED, grass: true })).toEqual(metres(230, 524));
  expect(at('wt9', 'takeoff', 0, 15, 600, -4)).toEqual(metres(136 * 1.2, 263 * 1.2));
});
it('SR20 G1: takes the lower of the manual’s two crosswind figures, p. 4-4 and 5-11', () => {
  expect(distancesFor('sr20g1')!.crosswindLimitKt).toBe(20);
});
