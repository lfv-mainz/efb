import { describe, expect, it } from 'vitest';
import { performance as data } from '../data';
import { chartDistance, pressureAltitude, windComponents, withCorrections, type Conditions } from './calc';

const performance = data as unknown as Parameters<typeof chartDistance>[0];
const a210 = performance.charts[0]!;
const a211 = performance.charts[1]!;
const base: Conditions = { pressureAltitudeFt: 0, tempC: 0, massKg: 750, headwindKt: 0 };
const takeoff = (c: Partial<Conditions>, chart = a211) =>
  chartDistance(performance, chart.takeoff, 'takeoff', { ...base, ...c });
const landing = (c: Partial<Conditions>) => chartDistance(performance, a211.landing, 'landing', { ...base, ...c });

const ok = (result: ReturnType<typeof takeoff>) => {
  if ('outside' in result) throw new Error(result.outside);
  return result;
};

describe('chartDistance', () => {
  // The manuals' own examples are read by hand and come out shorter than their graphs;
  // the calculation follows the graphs, so it may read longer, never noticeably shorter.
  const between = (value: number, manual: number, most: number) => {
    expect(value).toBeGreaterThanOrEqual(manual);
    expect(value).toBeLessThanOrEqual(manual * most);
  };
  const example = { pressureAltitudeFt: 1800, tempC: 18, massKg: 720, headwindKt: 8 };

  it('covers the A210 take-off example (218 m, 400 m)', () => {
    const r = ok(takeoff(example, a210));
    between(r.rollM, 218, 1.05);
    between(r.distanceM, 400, 1.07);
  });
  it('covers the A211 take-off example (202 m, 375 m) within its reading error', () => {
    const r = ok(takeoff(example));
    between(r.rollM, 202, 1.13);
    between(r.distanceM, 375, 1.13);
  });
  it('covers the landing example (160 m, 375 m)', () => {
    const r = ok(landing({ pressureAltitudeFt: 380, tempC: 20, massKg: 659, headwindKt: 9 }));
    between(r.rollM, 160, 1.03);
    between(r.distanceM, 375, 1.05);
  });
  it('returns the graph value at a point drawn in the graph', () => {
    expect(ok(takeoff({})).rollM).toBe(226);
  });
  it('gets shorter with headwind and less mass, longer with tailwind and heat', () => {
    const still = ok(takeoff({})).distanceM;
    expect(ok(takeoff({ headwindKt: 10 })).distanceM).toBeLessThan(still);
    expect(ok(takeoff({ massKg: 650 })).distanceM).toBeLessThan(still);
    expect(ok(takeoff({ headwindKt: -5 })).distanceM).toBeGreaterThan(still);
    expect(ok(takeoff({ tempC: 30 })).distanceM).toBeGreaterThan(still);
  });
  it.each([
    [{ massKg: 751 }, 'Masse über 750 kg'],
    [{ tempC: 41 }, 'Temperatur über 40 °C'],
    [{ headwindKt: -11 }, 'Rückenwind über 10 kt'],
    [{ pressureAltitudeFt: 8100 }, 'Druckhöhe über 8000 ft'],
  ])('gives no number beyond the graph: %j', (conditions, outside) => {
    expect(takeoff(conditions)).toEqual({ outside });
  });
  it('uses the edge of the graph for anything more favourable than it shows', () => {
    expect(takeoff({ massKg: 500 })).toEqual(takeoff({ massKg: 550 }));
    expect(takeoff({ tempC: -40 })).toEqual(takeoff({ tempC: -30 }));
    expect(takeoff({ headwindKt: 30 })).toEqual(takeoff({ headwindKt: 20 }));
    expect(takeoff({ pressureAltitudeFt: -200 })).toEqual(takeoff({}));
    expect(ok(takeoff({ massKg: 550, tempC: -30, headwindKt: 20 })).rollM).toBeGreaterThanOrEqual(117);
  });
});

describe('withCorrections', () => {
  const dry = { rollM: 200, distanceM: 400 };
  const none = { grass: false, wet: false, safety: false };
  it('lengthens the take-off roll on grass by a quarter', () => {
    expect(withCorrections(dry, 'takeoff', { ...none, grass: true })).toEqual({ rollM: 250, distanceM: 450 });
  });
  it('lengthens the landing on grass and when wet by 15 % each', () => {
    expect(withCorrections(dry, 'landing', { ...none, grass: true })).toEqual({ rollM: 230, distanceM: 460 });
    expect(withCorrections(dry, 'landing', { ...none, grass: true, wet: true })).toEqual({
      rollM: 265,
      distanceM: 529,
    });
    expect(withCorrections(dry, 'takeoff', { ...none, wet: true })).toEqual(dry);
  });
  it('applies the safety factors 1,33 and 1,43', () => {
    expect(withCorrections(dry, 'takeoff', { ...none, safety: true })).toEqual({ rollM: 266, distanceM: 532 });
    expect(withCorrections(dry, 'landing', { ...none, safety: true })).toEqual({ rollM: 286, distanceM: 572 });
  });
});

it('derives the pressure altitude from elevation and QNH', () => {
  expect(pressureAltitude(760, 1013.25)).toBe(760);
  expect(pressureAltitude(760, 993.25)).toBe(1300);
});
it('splits the wind into runway components', () => {
  expect(windComponents(250, 10, 250)).toEqual({ headwindKt: 10, crosswindKt: 0 });
  expect(windComponents(70, 10, 250)).toEqual({ headwindKt: -10, crosswindKt: 0 });
  expect(windComponents(340, 10, 250)).toEqual({ headwindKt: 0, crosswindKt: 10 });
});

it('takes wet grass on take-off like soft grass: roll plus 40 %', () => {
  expect(withCorrections({ rollM: 200, distanceM: 400 }, 'takeoff', { grass: true, wet: true, safety: false })).toEqual(
    { rollM: 280, distanceM: 480 },
  );
});
