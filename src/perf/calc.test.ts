import { describe, expect, it } from 'vitest';
import type { Cruise } from '../../scripts/cruise-schema';
import { cruise as data } from '../data';
import { climbSegment, cruiseSettings, densityAltitude, descentSegment, isaTempC, tripFor } from './calc';

const of = (id: string) => (data as unknown as Cruise[]).find((c) => c.profile === id)!;
const setting = (id: string, name: string, paFt: number, tempC: number) =>
  cruiseSettings(of(id), paFt, tempC).find((s) => s.name === name);

describe('atmosphere', () => {
  it('takes the standard temperature of the power tables', () => {
    expect([0, 4000, 5000].map(isaTempC)).toEqual([15, 7, 5]);
  });
  // Examples of the TAS graphs: A210 4500 ft / 10 °C gives 5000 ft, A211 5000 ft / 10 °C gives 5600 ft.
  it('reads the density altitude from the graph', () => {
    expect(densityAltitude(of('a210').densityAltitude, 4500, 10)).toBeCloseTo(4952, -1);
    expect(densityAltitude(of('a211').densityAltitude, 5000, 10)).toBeCloseTo(5565, -1);
  });
  it('gives no density altitude where the graph ends', () => {
    expect(densityAltitude(of('a210').densityAltitude, 0, -20)).toBeNull();
    expect(densityAltitude(of('a210').densityAltitude, 4000, 45)).toBeNull();
    expect(densityAltitude(of('a210').densityAltitude, 12500, 0)).toBeNull();
  });
});

describe('cruise', () => {
  it('copies the table at a tabulated altitude in standard atmosphere', () => {
    expect(setting('a210', '75 %', 4000, 7)).toMatchObject({ rpm: 2260, mpInHg: 24.3, fuelLph: 21.5 });
  });
  it('corrects manifold pressure and fuel flow for a warm day', () => {
    // A210 p. 5-10: 2000 ft, 65 %, ISA+10: 24.7 inHg + 3 % = 25.4, 16.0 l/h + 5 % = 16.8.
    expect(setting('a210', '65 %', 2000, 21)).toMatchObject({ mpInHg: 25.4, fuelLph: 16.8 });
  });
  // The planning examples: A210 p. 5-12 example 120 KTAS, A211 and A211i 121 KTAS.
  it.each([
    ['a210', 4500, 120],
    ['a211', 5000, 121],
    ['a211i', 5000, 121],
  ])('gives the true airspeed of the %s example', (id, paFt, ktas) => {
    expect(setting(id, '75 %', paFt, 10)!.ktas).toBe(ktas);
  });
  it('takes the higher of the two ways the manual has for the fuel flow', () => {
    // A211i at 5000 ft, 10 °C: table +0.5 % is 21.7; at 5565 ft density altitude it is 23.0.
    expect(setting('a211i', '75 %', 5000, 10)!.fuelLph).toBe(23);
    // A211: table +2.5 % is 22.5; at density altitude 22.2.
    expect(setting('a211', '75 %', 5000, 10)!.fuelLph).toBe(22.5);
  });
  it('offers no power setting above the last altitude of its column', () => {
    const names = (paFt: number) => cruiseSettings(of('a210'), paFt, isaTempC(paFt)).map((s) => s.name);
    expect(names(2000)).toEqual(['55 %', '65 %', '75 %', '85 %', 'MCP']);
    expect(names(4500)).toEqual(['55 %', '65 %', '75 %']);
    expect(names(12001)).toEqual([]);
  });
  it('gives no true airspeed above the graph', () => {
    expect(setting('a210', '55 %', 12000, -9)!.ktas).toBeNull();
  });
  it('follows the full throttle curve where a power line has met it', () => {
    // The 85 % line meets full throttle below 4000 ft density altitude, the 75 % line near 6300 ft.
    expect(setting('a210', '85 %', 4000, 7)!.ktas).toBe(126);
    expect(setting('a210', '75 %', 8000, -1)!.ktas).toBe(118);
  });
  it('reads full throttle at sea level', () => {
    expect(setting('a210', 'MCP', 0, 15)!.ktas).toBe(129);
  });
  it('marks the A211i settings without ECO mode', () => {
    expect(setting('a211i', '75 %', 5000, 5)!.noEco).toBe(false);
    expect(setting('a211i', '75 %', 5500, 4)!.noEco).toBe(true);
    expect(setting('a210', '75 %', 6000, 3)!.noEco).toBe(false);
  });
});

describe('consumption for planning', () => {
  it('takes the endurance graph where it allows less than the power table', () => {
    // A210 p. 5-10: 16.8 l/h at 4000 ft. p. 5-13: 5.6 h at 4000 ft, which takes about 17.7 l/h.
    const found = setting('a210', '65 %', 4000, 7)!;
    expect(found.fuelLph).toBe(16.8);
    expect(found.planLph).toBeCloseTo(17.7, 0);
  });
  it('keeps the table where that already reads higher', () => {
    const found = setting('a211i', '75 %', 6000, 3)!;
    expect(found.planLph).toBe(found.fuelLph);
  });
});

describe('climb and descent', () => {
  it('subtracts the departure field and adds 10 % for every started 8 °C above ISA', () => {
    // A211 p. 5-18 example: 1800 to 5000 ft, up to 7 °C above ISA: 6.5 min, 7.5 NM, 3.5 l.
    const found = climbSegment(of('a211').climb, 1800, 5000, 7)!;
    expect(found.timeMin).toBeCloseTo(6.5, 0);
    expect(found.distanceNm).toBeCloseTo(7.5, 0);
    expect(found.fuelL).toBeCloseTo(3.4, 1);
    expect(climbSegment(of('a211').climb, 0, 5000, 9)!.fuelL).toBeCloseTo(4.7 * 1.2, 5);
    expect(climbSegment(of('a211').climb, 0, 5000, -5)!.fuelL).toBeCloseTo(4.7, 5);
  });
  it('needs nothing without a climb and ends with the graph', () => {
    expect(climbSegment(of('a210').climb, 3000, 2000, 0)).toEqual({ fuelL: 0, timeMin: 0, distanceNm: 0 });
    expect(climbSegment(of('a210').climb, 0, 13500, 0)).toBeNull();
  });
  it('reads the descent from the straight lines', () => {
    // A211 p. 5-19 example: 5000 to 380 ft: 6.2 min, 13.45 NM, 0.9 l.
    const found = descentSegment(of('a211').descent, 5000, 380)!;
    // Graph readings, so to a tenth.
    expect(Math.abs(found.timeMin - 6.2)).toBeLessThan(0.1);
    expect(Math.abs(found.distanceNm - 13.45)).toBeLessThan(0.25);
    expect(Math.abs(found.fuelL - 0.9)).toBeLessThan(0.1);
  });
});

describe('endurance and range', () => {
  const none = { fuelL: 0, timeMin: 0, distanceNm: 0 };
  const climb = { fuelL: 4, timeMin: 9, distanceNm: 10 };
  const descent = { fuelL: 1, timeMin: 6, distanceNm: 13 };
  const at75 = { planLph: 20, ktas: 120 };
  const rules = of('a210').fuel;

  it('takes off taxi fuel, climb, descent and the reserve', () => {
    // 77 - 2 - 4 - 1 - 10 = 60 l, 3 h at 20 l/h.
    expect(tripFor(at75, { climb, descent, fuelL: 77, reserveMin: 30, rules })).toEqual({
      timeMin: 195,
      rangeNm: 383,
      reserveL: 10,
    });
  });
  it('keeps at least the 7.5 l of the manual for 30 minutes', () => {
    const low = { planLph: 14, ktas: 100 };
    const found = tripFor(low, { climb: none, descent: none, fuelL: 37.5, reserveMin: 30, rules });
    expect(found).toMatchObject({ reserveL: 7.5, timeMin: 120 });
  });
  it('honours a shorter reserve the pilot sets', () => {
    const found = tripFor(at75, { climb: none, descent: none, fuelL: 22, reserveMin: 0, rules });
    expect(found).toMatchObject({ reserveL: 0, timeMin: 60 });
  });
  it('says so when the fuel does not cover the reserve', () => {
    expect(tripFor(at75, { climb, descent, fuelL: 16, reserveMin: 30, rules })).toBeNull();
  });
  it('gives an endurance but no range without a true airspeed', () => {
    const found = tripFor({ planLph: 20, ktas: null }, { climb, descent, fuelL: 77, reserveMin: 30, rules });
    expect(found).toMatchObject({ timeMin: 195, rangeNm: null });
  });
});
