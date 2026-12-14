import { expect, it } from 'vitest';
import { profiles } from './profiles';
import { fleet } from '../aircraft/fleet';
import { calculate, limitAt, type Loading } from './calc';

const profile = (registration: string) => profiles.find((p) => p.registrations.includes(registration))!;
const empty = (massKg: number, momentKgm: number, maxTakeoffKg: number) => ({ emptyMassKg: massKg, armM: momentKgm / massKg, maxTakeoffKg });
const load = (over: Partial<Loading>): Loading => ({
  pilotKg: 80, pilotSeat: 0.5, passengerKg: 0, passengerSeat: 0.5, rearKg: 0, baggageKg: 0, fuelL: 0, fuel2L: 0, tripL: 0, ...over,
});

it('DR400 manual example: 991 kg, within limits', () => {
  // 90 l main tank and 68 l wing tanks, as on page 6-4.
  const result = calculate(profile('D-EUPS'), empty(620, 200, 1100), load({ pilotKg: 75, passengerKg: 75, rearKg: 90, baggageKg: 17, fuelL: 90, fuel2L: 68 }));
  expect(result.takeoff.massKg).toBeCloseTo(990.8, 1);
  expect(result.takeoff.armM).toBeGreaterThan(0.475);
  expect(result.takeoff.armM).toBeLessThan(0.49);
  expect(result.problems).toEqual([]);
});

it('FK9 manual example: 450 kg at 0.383 m', () => {
  const result = calculate(profile('D-MMZG'), empty(285, 86.95, 600), load({ pilotKg: 75, passengerKg: 75, baggageKg: 5, fuelL: 10 / 0.72 }));
  expect(result.takeoff.massKg).toBeCloseTo(450, 5);
  expect(result.takeoff.armM).toBeCloseTo(0.3834, 3);
});

it('SR20: the loading from the manual tables', () => {
  const result = calculate(profile('D-EUMZ'), empty(971, 971 * 3.582, 1361), load({ pilotKg: 77.11, passengerKg: 77.11, baggageKg: 18.14, fuelL: 151.2 }));
  expect(result.takeoff.massKg).toBeCloseTo(1252.2, 0);
  expect(result.takeoff.armM).toBeCloseTo(3.6426, 3);
  expect(result.problems).toEqual([]);
});

it('reads sloped limits at the mass in question', () => {
  const dr400 = profile('D-EUPS');
  expect(limitAt(dr400.cgForeM, 700)).toBe(0.205);
  expect(limitAt(dr400.cgForeM, 925)).toBeCloseTo(0.3165, 4);
  expect(limitAt(dr400.cgForeM, 1100)).toBe(0.428);
  expect(limitAt(profile('D-EUKS').cgAftM, 700)).toBe(0.523);
});

it.each([
  [{ pilotKg: 111 }, 'Pilot oder Passagier über 110 kg'],
  [{ pilotKg: 55 }, 'Pilot unter 60 kg'],
  [{ fuelL: 58 }, 'Kraftstoff über 57 l ausfliegbar'],
  [{ baggageKg: 21 }, 'Gepäck über 20 kg'],
])('FK9 seat, fuel and baggage limits: %j', (over, message) => {
  expect(calculate(profile('D-MMZG'), empty(351.4, 113.814, 600), load(over)).problems).toContain(message);
});

it('SR20: above 1315 kg only wing fuel may be on top', () => {
  const result = calculate(profile('D-EUMZ'), empty(971, 971 * 3.582, 1361), load({ pilotKg: 90, passengerKg: 90, rearKg: 150, baggageKg: 30, fuelL: 20 }));
  expect(result.problems).toContain('Ohne Kraftstoff über 1315 kg');
});

it('DR400: both burn orders of the two tanks are checked for landing', () => {
  const full = load({ rearKg: 154, baggageKg: 40, fuelL: 109, fuel2L: 80, tripL: 80 });
  const result = calculate(profile('D-EUPS'), empty(652.22, 232.259, 1100), full);
  // Burning the wing tanks first leaves the weight far back, the main tank first far forward.
  expect(result.landing.aftM - result.landing.foreM).toBeGreaterThan(0.06);
});

it('PA-28 manual example: 1107 kg at 2.30 m', () => {
  // Page 6-9, after the 3 kg burnt for start and taxi: 118 kg of fuel.
  const result = calculate(profile('D-ETIK'), empty(681, 681 * 2.18, 1107), load({ pilotKg: 77, passengerKg: 77, rearKg: 154, fuelL: 118 / 0.72 }));
  expect(result.takeoff.massKg).toBeCloseTo(1107, 0);
  expect(result.takeoff.armM).toBeCloseTo(2.299, 3);
});

it('SR20 G6: a usual loading is within the limits', () => {
  const result = calculate(profile('D-ELHW'), empty(958.9, 958.9 * 3.598, 1428.8), load({ pilotKg: 77.11, passengerKg: 77.11, baggageKg: 18.14, fuelL: 151.2 }));
  expect(result.takeoff.massKg).toBeCloseTo(1240.4, 0);
  expect(result.takeoff.armM).toBeCloseTo(3.66, 2);
  expect(result.problems).toEqual([]);
});

it('SR20 G6: the aft limit is FS 148.1 at every mass, as in the limitations section', () => {
  expect(limitAt(profile('D-ELHW').cgAftM, 2550 * 0.45359237)).toBeCloseTo(148.1 * 0.0254, 3);
});

// D-ETIK: the manual's wheel arms give 1.998 m, the filed weighing 2.146 m.
const etik = fleet.find((a) => a.registration === 'D-ETIK')!.weighing!;

it('D-ETIK: the empty centre of gravity is worked out with the arms of the manual', () => {
  // Scale readings of 2014 with arms 0.787 and 2.786 m, less 130.7 kg of fuel at 2.413 m.
  const moment = 296 * 0.787 + (259.5 + 264) * 2.786 - 130.7 * 2.413;
  expect(etik.armM).toBeCloseTo(moment / 688.8, 3);
  const front = calculate(profile('D-ETIK'), etik, load({ pilotKg: 80, passengerKg: 75, fuelL: 120 }));
  expect(front.problems).toContainEqual(expect.stringContaining('Schwerpunkt beim Start zu weit vorn'));
});

it('D-ETIK: the rear limit is checked with the filed weighing as well', () => {
  const result = calculate(profile('D-ETIK'), etik, load({ pilotKg: 60, rearKg: 154, baggageKg: 90 }));
  // With 1.998 m alone this would pass at about 2.30 m.
  expect(result.takeoff.armM).toBeLessThan(2.36);
  expect(result.takeoff.aftM).toBeGreaterThan(2.36);
  expect(result.problems).toContainEqual(expect.stringContaining('Schwerpunkt beim Start zu weit hinten'));
});
