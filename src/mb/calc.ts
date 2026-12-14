import { fromLitres, unitName } from '../fuelUnits';
import { number } from '../i18n/format';
import { t } from '../i18n';
import type { LoadingProfile } from '../../scripts/loading-schema';

export interface Loading {
  pilotKg: number;
  /** 0 = seat fully forward, 1 = fully aft. */
  pilotSeat: number;
  passengerKg: number;
  passengerSeat: number;
  rearKg: number;
  baggageKg: number;
  fuelL: number;
  /** The second tank, where there is one. */
  fuel2L: number;
  tripL: number;
  /** Burnt on the ground, before take-off. */
  taxiL: number;
}

export interface Weighed {
  emptyMassKg: number;
  armM: number;
  maxTakeoffKg: number;
}

export interface Point {
  massKg: number;
  armM: number;
}

/** A point for the entered seat positions, with the centre of gravity for seats fully forward and aft. */
export interface Flown extends Point {
  foreM: number;
  aftM: number;
  /** Mass and centre of gravity are within the limits for this phase of the flight. */
  within: boolean;
}

export interface Result {
  zeroFuel: Point;
  takeoff: Flown;
  landing: Flown;
  problems: string[];
}

type Part = [massKg: number, armM: number];

// Guards against rounding noise when a value sits exactly on a limit.
const EPSILON = 1e-9;

const point = (parts: Part[]): Point => {
  const massKg = parts.reduce((sum, [mass]) => sum + mass, 0);
  const moment = parts.reduce((sum, [mass, arm]) => sum + mass * arm, 0);
  return { massKg, armM: moment / massKg };
};

type Limit = LoadingProfile['cgForeM'];

/** The centre of gravity limit at a mass; beyond the outer points it stays as at the end. */
export function limitAt(limit: Limit, massKg: number): number {
  if (typeof limit === 'number') return limit;
  const points = limit as [number, number][];
  const next = points.findIndex(([mass]) => mass >= massKg);
  if (next === 0) return points[0]![1];
  if (next < 0) return points.at(-1)![1];
  const [[m0, a0], [m1, a1]] = [points[next - 1]!, points[next]!];
  return a0 + ((a1 - a0) * (massKg - m0)) / (m1 - m0);
}

// Where the seats are is not asked, so each limit is checked with them where it is hardest to meet.
type Flight = Omit<Flown, 'within'>;

const tooFarAft = (profile: LoadingProfile, { massKg, aftM }: Flight) =>
  aftM > limitAt(profile.cgAftM, massKg) + EPSILON;
const tooFarForward = (profile: LoadingProfile, { massKg, foreM }: Flight) =>
  foreM < limitAt(profile.cgForeM, massKg) - EPSILON;

function centreProblems(profile: LoadingProfile, aft: string, fore: string, point: Flight): string[] {
  return [...(tooFarAft(profile, point) ? [aft] : []), ...(tooFarForward(profile, point) ? [fore] : [])];
}

const judged = (profile: LoadingProfile, point: Flight, maxKg: number): Flown => ({
  ...point,
  within: point.massKg <= maxKg + EPSILON && !tooFarAft(profile, point) && !tooFarForward(profile, point),
});

/** What is left in the two tanks after the trip, for each order in which they might be used. */
function remaining(main: number, second: number, trip: number): [number, number][] {
  if (second === 0) return [[main - trip, 0]];
  const share = (main + second - trip) / (main + second);
  const after = (first: number, then: number) => [Math.max(0, first - trip), then - Math.max(0, trip - first)];
  const [mainFirst, secondFirst] = [after(main, second), after(second, main)];
  // The first entry is the one shown: both tanks used evenly.
  return [[main * share, second * share], mainFirst as [number, number], [secondFirst[1]!, secondFirst[0]!]];
}

function seatProblems(profile: LoadingProfile, { pilotKg, passengerKg }: Loading): string[] {
  const words = t().mb;
  const { seatMaxKg, pilotMinKg } = profile;
  return [
    ...(seatMaxKg && Math.max(pilotKg, passengerKg) > seatMaxKg ? [words.seatOver(seatMaxKg)] : []),
    ...(pilotMinKg && pilotKg > 0 && pilotKg < pilotMinKg ? [words.pilotUnder(pilotMinKg)] : []),
  ];
}

function weightProblems(
  profile: LoadingProfile,
  weighed: Weighed,
  loading: Loading,
  { zeroFuel, takeoff, landing }: Omit<Result, 'problems'>,
): string[] {
  const words = t().mb;
  const unit = profile.fuelUnit ?? 'l';
  const { baggageKg, fuelL, fuel2L, tripL, taxiL } = loading;
  const onBoard = fuelL + fuel2L;
  const second = profile.secondTank?.usableFuelL ?? 0;
  const checks: [boolean, string][] = [
    [baggageKg > profile.maxBaggageKg, words.baggageOver(profile.maxBaggageKg)],
    [fuelL > profile.usableFuelL, words.fuelOver(`${number(fromLitres(profile.usableFuelL, unit))} ${unitName(unit)}`)],
    [fuel2L > second, words.secondFuelOver(number(second))],
    // Before any fuel is entered the taxi fuel is not missed yet.
    [tripL + (onBoard > 0 ? taxiL : 0) > onBoard + EPSILON, words.tripOverFuel],
    [zeroFuel.massKg > (profile.maxZeroFuelKg ?? Infinity) + EPSILON, words.zeroFuelOver(profile.maxZeroFuelKg ?? 0)],
    [takeoff.massKg > weighed.maxTakeoffKg + EPSILON, words.takeoffMassOver(weighed.maxTakeoffKg)],
    [landing.massKg > profile.maxLandingKg + EPSILON, words.landingMassOver(profile.maxLandingKg)],
  ];
  return checks.filter(([broken]) => broken).map(([, message]) => message);
}

export function calculate(profile: LoadingProfile, weighed: Weighed, loading: Loading): Result {
  const { pilotKg, passengerKg, rearKg, baggageKg, fuelL, fuel2L, tripL, taxiL } = loading;
  const words = t().mb;
  const seatArm = (aft: number) => profile.seatArmForeM + (profile.seatArmAftM - profile.seatArmForeM) * aft;
  const dry = (pilotSeat: number, passengerSeat: number): Part[] => [
    [weighed.emptyMassKg, weighed.armM],
    [pilotKg, seatArm(pilotSeat)],
    [passengerKg, seatArm(passengerSeat)],
    [rearKg, profile.rearArmM ?? 0],
    [baggageKg, profile.baggageArmM],
  ];
  const fuel = ([main, second]: [number, number]): Part[] => [
    [main * profile.fuelKgPerL, profile.fuelArmM],
    [second * profile.fuelKgPerL, profile.secondTank?.armM ?? 0],
  ];
  const flown = (states: [number, number][]): Flight => ({
    ...point([...dry(loading.pilotSeat, loading.passengerSeat), ...fuel(states[0]!)]),
    foreM: Math.min(...states.map((tanks) => point([...dry(0, 0), ...fuel(tanks)]).armM)),
    aftM: Math.max(...states.map((tanks) => point([...dry(1, 1), ...fuel(tanks)]).armM)),
  });
  const zeroFuel = point(dry(loading.pilotSeat, loading.passengerSeat));
  // No more is burnt than there is, so that empty tanks stay empty.
  const afterBurning = (litres: number) => flown(remaining(fuelL, fuel2L, Math.min(litres, fuelL + fuel2L)));
  const takeoff = judged(profile, afterBurning(taxiL), weighed.maxTakeoffKg);
  const landingMax = Math.min(profile.maxLandingKg, weighed.maxTakeoffKg);
  const landing = judged(profile, afterBurning(taxiL + tripL), landingMax);

  const entered = [pilotKg, passengerKg, rearKg, baggageKg, fuelL, fuel2L, tripL, taxiL];
  if (entered.some((value) => !(value >= 0))) {
    return { zeroFuel, takeoff, landing, problems: [words.onlyNumbers] };
  }

  const problems = [
    ...weightProblems(profile, weighed, loading, { zeroFuel, takeoff, landing }),
    ...seatProblems(profile, loading),
    ...centreProblems(profile, words.aftAtTakeoff, words.foreAtTakeoff, takeoff),
    ...centreProblems(profile, words.aftAtLanding, words.foreAtLanding, landing),
  ];
  return { zeroFuel, takeoff, landing, problems };
}
