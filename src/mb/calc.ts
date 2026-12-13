import { number } from '../i18n/format';
import { t } from '../i18n';
import type { LoadingProfile } from '../../scripts/loading-schema';

export interface Loading {
  pilotKg: number;
  /** 0 = seat fully forward, 1 = fully aft. */
  pilotSeat: number;
  passengerKg: number;
  passengerSeat: number;
  baggageKg: number;
  fuelL: number;
  tripL: number;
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

export interface Result {
  zeroFuel: Point;
  takeoff: Point;
  landing: Point;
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

function centreProblems(profile: LoadingProfile, aft: string, fore: string, { armM }: Point): string[] {
  if (armM > profile.cgAftM + EPSILON) return [aft];
  if (armM < profile.cgForeM - EPSILON) return [fore];
  return [];
}

export function calculate(profile: LoadingProfile, weighed: Weighed, loading: Loading): Result {
  const { pilotKg, passengerKg, baggageKg, fuelL, tripL } = loading;
  const words = t().mb;
  const seatArm = (aft: number) =>
    profile.seatArmForeM + (profile.seatArmAftM - profile.seatArmForeM) * aft;
  const dry: Part[] = [
    [weighed.emptyMassKg, weighed.armM],
    [pilotKg, seatArm(loading.pilotSeat)],
    [passengerKg, seatArm(loading.passengerSeat)],
    [baggageKg, profile.baggageArmM],
  ];
  const fuel = (litres: number): Part => [litres * profile.fuelKgPerL, profile.fuelArmM];
  const zeroFuel = point(dry);
  const takeoff = point([...dry, fuel(fuelL)]);
  const landing = point([...dry, fuel(fuelL - tripL)]);

  const entered = [pilotKg, passengerKg, baggageKg, fuelL, tripL];
  if (entered.some((value) => !(value >= 0))) {
    return { zeroFuel, takeoff, landing, problems: [words.onlyNumbers] };
  }

  const checks: [boolean, string][] = [
    [baggageKg > profile.maxBaggageKg, words.baggageOver(profile.maxBaggageKg)],
    [fuelL > profile.usableFuelL, words.fuelOver(number(profile.usableFuelL))],
    [tripL > fuelL, words.tripOverFuel],
    [takeoff.massKg > weighed.maxTakeoffKg + EPSILON, words.takeoffMassOver(weighed.maxTakeoffKg)],
    [landing.massKg > profile.maxLandingKg + EPSILON, words.landingMassOver(profile.maxLandingKg)],
  ];
  const problems = [
    ...checks.filter(([broken]) => broken).map(([, message]) => message),
    ...centreProblems(profile, words.aftAtTakeoff, words.foreAtTakeoff, takeoff),
    ...centreProblems(profile, words.aftAtLanding, words.foreAtLanding, landing),
  ];
  return { zeroFuel, takeoff, landing, problems };
}
