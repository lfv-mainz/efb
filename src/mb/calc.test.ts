import { describe, expect, it } from 'vitest';
import { loadingProfiles as profiles, fleet } from '../data';
import { calculate, type Loading, limitAt } from './calc';
import { profileFor } from '../aircraft/selection';

describe('calc', () => {
  const a210 = profiles.find((p) => p.id === 'a210')!;
  const a211 = profiles.find((p) => p.id === 'a211')!;
  const a211i = profiles.find((p) => p.id === 'a211i')!;
  const weighing = (emptyMassKg: number, armM: number) => ({ emptyMassKg, armM, maxTakeoffKg: 750 });
  const loading = (over: Partial<Loading> = {}): Loading => ({
    pilotKg: 80,
    pilotSeat: 0.75,
    passengerKg: 0,
    passengerSeat: 0.75,
    rearKg: 0,
    fuel2L: 0,
    baggageKg: 0,
    fuelL: 60,
    tripL: 0,
    taxiL: 0,
    ...over,
  });

  describe('calculate, worked examples from the flight manuals', () => {
    it('A211: 748 kg within limits', () => {
      const result = calculate(
        a211,
        weighing(506, 223 / 506),
        loading({
          pilotKg: 55,
          pilotSeat: 0,
          passengerKg: 100,
          passengerSeat: 0.5,
          baggageKg: 15,
          fuelL: 100,
        }),
      );
      expect(result.takeoff.massKg).toBeCloseTo(748, 5);
      expect(result.takeoff.armM).toBeCloseTo(0.462, 3);
      expect(result.zeroFuel.massKg).toBeCloseTo(676, 5);
      expect(result.problems).toEqual([]);
    });
    it('A210: 670.9 kg at 0.453 m', () => {
      const result = calculate(
        a210,
        weighing(490, 210 / 490),
        loading({
          pilotKg: 82,
          baggageKg: 20,
          fuelL: 109.6,
        }),
      );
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
      const fore = calculate(a211, weighing(525.9, 0.4), loading({ fuelL: 0, pilotKg: 0 }));
      expect(fore.problems).toContain('Schwerpunkt beim Start zu weit vorn (Sitze ganz vorn)');
    });
  });

  describe('calculate, seat positions nobody entered', () => {
    // The reviewer's case: within limits with the seats in the middle, not with them fully aft.
    const two = () =>
      calculate(
        a211,
        weighing(525.9, 0.461),
        loading({
          pilotKg: 80,
          pilotSeat: 0.5,
          passengerKg: 80,
          passengerSeat: 0.5,
          baggageKg: 40,
          fuelL: 30,
          tripL: 15,
        }),
      );

    it('checks the aft limit with both seats fully aft', () => {
      expect(two().takeoff.armM).toBeLessThan(a211.cgAftM as number);
      expect(two().takeoff.aftM).toBeGreaterThan(a211.cgAftM as number);
      expect(two().problems).toContain('Schwerpunkt beim Start zu weit hinten (Sitze ganz hinten)');
      expect(two().problems).toContain('Schwerpunkt bei der Landung zu weit hinten (Sitze ganz hinten)');
    });
    it('has no range where the seats are fixed', () => {
      const fixed = calculate(a210, weighing(490, 0.43), loading({}));
      expect(fixed.takeoff.foreM).toBeCloseTo(fixed.takeoff.aftM, 9);
    });
  });
});

describe('moreAircraft', () => {
  const profile = (registration: string) => profileFor(registration)!;
  const empty = (massKg: number, momentKgm: number, maxTakeoffKg: number) => ({
    emptyMassKg: massKg,
    armM: momentKgm / massKg,
    maxTakeoffKg,
  });
  const load = (over: Partial<Loading>): Loading => ({
    pilotKg: 80,
    pilotSeat: 0.5,
    passengerKg: 0,
    passengerSeat: 0.5,
    rearKg: 0,
    baggageKg: 0,
    fuelL: 0,
    fuel2L: 0,
    taxiL: 0,
    tripL: 0,
    ...over,
  });

  it('DR400 manual example: 991 kg, within limits', () => {
    // 90 l main tank and 68 l wing tanks, as on page 6-4.
    const result = calculate(
      profile('D-EUPS'),
      empty(620, 200, 1100),
      load({ pilotKg: 75, passengerKg: 75, rearKg: 90, baggageKg: 17, fuelL: 90, fuel2L: 68 }),
    );
    expect(result.takeoff.massKg).toBeCloseTo(990.8, 1);
    expect(result.takeoff.armM).toBeGreaterThan(0.475);
    expect(result.takeoff.armM).toBeLessThan(0.49);
    expect(result.problems).toEqual([]);
  });

  it('FK9 manual example: 450 kg at 0.383 m', () => {
    const result = calculate(
      profile('D-MMZG'),
      empty(285, 86.95, 600),
      load({ pilotKg: 75, passengerKg: 75, baggageKg: 5, fuelL: 10 / 0.72 }),
    );
    expect(result.takeoff.massKg).toBeCloseTo(450, 5);
    expect(result.takeoff.armM).toBeCloseTo(0.3834, 3);
  });

  it('SR20: the loading from the manual tables', () => {
    const result = calculate(
      profile('D-EUMZ'),
      empty(971, 971 * 3.582, 1361),
      load({ pilotKg: 77.11, passengerKg: 77.11, baggageKg: 18.14, fuelL: 151.2 }),
    );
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
    const result = calculate(
      profile('D-EUMZ'),
      empty(971, 971 * 3.582, 1361),
      load({ pilotKg: 90, passengerKg: 90, rearKg: 150, baggageKg: 30, fuelL: 20 }),
    );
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
    const result = calculate(
      profile('D-ETIK'),
      empty(681, 681 * 2.18, 1107),
      load({ pilotKg: 77, passengerKg: 77, rearKg: 154, fuelL: 118 / 0.72 }),
    );
    expect(result.takeoff.massKg).toBeCloseTo(1107, 0);
    expect(result.takeoff.armM).toBeCloseTo(2.299, 3);
  });

  it('SR20 G6: a usual loading is within the limits', () => {
    const result = calculate(
      profile('D-ELHW'),
      empty(958.9, 958.9 * 3.598, 1428.8),
      load({ pilotKg: 77.11, passengerKg: 77.11, baggageKg: 18.14, fuelL: 151.2 }),
    );
    expect(result.takeoff.massKg).toBeCloseTo(1240.4, 0);
    expect(result.takeoff.armM).toBeCloseTo(3.66, 2);
    expect(result.problems).toEqual([]);
  });

  it('SR20 G6: the aft limit is FS 148.1 at every mass, as in the limitations section', () => {
    expect(limitAt(profile('D-ELHW').cgAftM, 2550 * 0.45359237)).toBeCloseTo(148.1 * 0.0254, 3);
  });

  // D-ETIK: the weighing report of 15.01.2014, 688.80 kg at 214.59 cm, confirmed by the owner.
  const etik = fleet.find((a) => a.registration === 'D-ETIK')!.weighing!;

  it('D-ETIK: takes the empty mass and arm from the weighing report', () => {
    expect(etik).toMatchObject({ date: '2014-01-15', emptyMassKg: 688.8 });
    expect(etik.armM).toBeCloseTo(2.1459, 4);
    const front = calculate(profile('D-ETIK'), etik, load({ pilotKg: 80, passengerKg: 75, fuelL: 120 }));
    expect(front.problems).toEqual([]);
  });
});

describe('taxi fuel', () => {
  const a211 = profiles.find((p) => p.id === 'a211')!;
  const weighed = { emptyMassKg: 506, armM: 0.44, maxTakeoffKg: 750 };
  const flight = (over: Partial<Loading>) =>
    calculate(a211, weighed, {
      pilotKg: 80,
      pilotSeat: 0.5,
      passengerKg: 0,
      passengerSeat: 0.5,
      rearKg: 0,
      baggageKg: 0,
      fuelL: 60,
      fuel2L: 0,
      tripL: 0,
      taxiL: 0,
      ...over,
    });

  it('comes off before take-off, and so off the landing mass too', () => {
    const [without, withIt] = [flight({ tripL: 20 }), flight({ tripL: 20, taxiL: 2 })];
    expect(without.takeoff.massKg - withIt.takeoff.massKg).toBeCloseTo(1.44);
    expect(without.landing.massKg - withIt.landing.massKg).toBeCloseTo(1.44);
    expect(withIt.zeroFuel.massKg).toBe(without.zeroFuel.massKg);
  });
  it('never takes more than there is', () => {
    const empty = flight({ fuelL: 0, taxiL: 2 });
    expect(empty.takeoff.massKg).toBe(empty.zeroFuel.massKg);
    expect(empty.problems).toEqual([]);
  });
  it('counts towards the fuel that is needed', () => {
    expect(flight({ tripL: 59, taxiL: 2 }).problems).toContain('Verbrauch größer als Kraftstoff');
    expect(flight({ tripL: 58, taxiL: 2 }).problems).toEqual([]);
  });
});
