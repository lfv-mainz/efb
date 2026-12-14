import { describe, expect, it } from 'vitest';
import { profiles } from './profiles';
import { calculate, type Loading } from './calc';

const a210 = profiles.find((p) => p.registrations.includes('D-EWER'))!;
const a211 = profiles.find((p) => p.registrations.includes('D-EUKS'))!;
const a211i = profiles.find((p) => p.registrations.includes('D-EZHS'))!;
const weighing = (emptyMassKg: number, armM: number) => ({ emptyMassKg, armM, maxTakeoffKg: 750 });
const loading = (over: Partial<Loading> = {}): Loading => ({
  pilotKg: 80, pilotSeat: 0.75, passengerKg: 0, passengerSeat: 0.75, rearKg: 0, fuel2L: 0,
  baggageKg: 0, fuelL: 60, tripL: 0, ...over,
});

describe('calculate, worked examples from the flight manuals', () => {
  it('A211: 748 kg within limits', () => {
    const result = calculate(a211, weighing(506, 223 / 506), loading({
      pilotKg: 55, pilotSeat: 0, passengerKg: 100, passengerSeat: 0.5, baggageKg: 15, fuelL: 100,
    }));
    expect(result.takeoff.massKg).toBeCloseTo(748, 5);
    expect(result.takeoff.armM).toBeCloseTo(0.462, 3);
    expect(result.zeroFuel.massKg).toBeCloseTo(676, 5);
    expect(result.problems).toEqual([]);
  });
  it('A210: 670.9 kg at 0.453 m', () => {
    const result = calculate(a210, weighing(490, 210 / 490), loading({
      pilotKg: 82, baggageKg: 20, fuelL: 109.6,
    }));
    expect(result.takeoff.massKg).toBeCloseTo(670.9, 1);
    expect(result.takeoff.armM).toBeCloseTo(0.453, 3);
  });
  it('takes the trip fuel off for landing', () => {
    const result = calculate(a211, weighing(525.9, 0.461), loading({ fuelL: 80, tripL: 30 }));
    expect(result.takeoff.massKg - result.landing.massKg).toBeCloseTo(21.6, 5);
  });
});

describe('calculate, limits', () => {
  const problems = (over: Partial<Loading>, profile = a211) =>
    calculate(profile, weighing(525.9, 0.461), loading(over)).problems;

  it.each([
    [{ pilotKg: 100, passengerKg: 100, fuelL: 100 }, 'Startmasse über 750 kg'],
    [{ baggageKg: 41 }, 'Gepäck über 40 kg'],
    [{ fuelL: 110 }, 'Kraftstoff über 109,6 l ausfliegbar'],
    [{ fuelL: 20, tripL: 30 }, 'Verbrauch größer als Kraftstoff'],
    [{ pilotKg: -1 }, 'Bitte nur Zahlen ab 0 eingeben'],
    [{ fuelL: Number.NaN }, 'Bitte nur Zahlen ab 0 eingeben'],
  ])('%j -> %s', (over, message) => expect(problems(over)).toContain(message));
  it('knows the A211i holds less', () =>
    expect(problems({ fuelL: 100 }, a211i)).toContain('Kraftstoff über 97 l ausfliegbar'));
  it('names a centre of gravity outside the range', () => {
    const aft = calculate(a211, weighing(525.9, 0.51), loading({ baggageKg: 40, fuelL: 0 }));
    expect(aft.problems).toContain('Schwerpunkt beim Start zu weit hinten (Sitze ganz hinten)');
    const fore = calculate(a211, weighing(525.9, 0.40), loading({ fuelL: 0, pilotKg: 0 }));
    expect(fore.problems).toContain('Schwerpunkt beim Start zu weit vorn (Sitze ganz vorn)');
  });
});

describe('calculate, seat positions nobody entered', () => {
  // The reviewer's case: within limits with the seats in the middle, not with them fully aft.
  const two = () =>
    calculate(a211, weighing(525.9, 0.461), loading({
      pilotKg: 80, pilotSeat: 0.5, passengerKg: 80, passengerSeat: 0.5, baggageKg: 40, fuelL: 30, tripL: 15,
    }));

  it('checks the aft limit with both seats fully aft', () => {
    expect(two().takeoff.armM).toBeLessThan((a211.cgAftM as number));
    expect(two().takeoff.aftM).toBeGreaterThan((a211.cgAftM as number));
    expect(two().problems).toContain('Schwerpunkt beim Start zu weit hinten (Sitze ganz hinten)');
    expect(two().problems).toContain('Schwerpunkt bei der Landung zu weit hinten (Sitze ganz hinten)');
  });
  it('has no range where the seats are fixed', () => {
    const fixed = calculate(a210, weighing(490, 0.43), loading({}));
    expect(fixed.takeoff.foreM).toBeCloseTo(fixed.takeoff.aftM, 9);
  });
});
