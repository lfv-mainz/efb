import type { LoadingProfile } from '../../scripts/loading-schema';
import { fromLitres, unitName } from '../fuelUnits';
import { number } from '../i18n/format';
import { t } from '../i18n';
import { calculate, limitAt, type Point, type Result, type Weighed } from '../mb/calc';
import { readInputs } from '../mb/savedInputs';
import { toLoading } from '../mb/toLoading';

export interface Line {
  name: string;
  massKg: number;
  armM: number;
  /** A sum of the lines above, printed bold. */
  total?: boolean;
}

export interface LoadSheet {
  lines: Line[];
  result: Result;
  /** CG limits at the take-off and landing mass, fore and aft. */
  limits: { takeoff: [number, number]; landing: [number, number] };
}

const line = (name: string, { massKg, armM }: Point, total = false): Line => ({ name, massKg, armM, total });

/** The part between two points: what was added (or burnt) from one to the next. */
const between = (from: Point, to: Point): Point => {
  const massKg = to.massKg - from.massKg;
  const moment = to.massKg * to.armM - from.massKg * from.armM;
  return { massKg, armM: massKg === 0 ? Number.NaN : moment / massKg };
};

const SEAT_MIDDLE = 0.5;

/**
 * The loading entered in M&B as station lines, or null while no pilot is entered.
 * Totals come from `calculate`, so the sheet shows exactly what the M&B page shows.
 */
export function loadSheet(registration: string, profile: LoadingProfile, weighed: Weighed): LoadSheet | null {
  const inputs = readInputs(registration);
  if (!inputs) return null;
  const unit = profile.fuelUnit ?? 'l';
  const loading = toLoading(inputs, unit);
  if (!(loading.pilotKg > 0)) return null;
  const result = calculate(profile, weighed, loading);
  const words = t().sheet;
  const seat = profile.seatArmForeM + (profile.seatArmAftM - profile.seatArmForeM) * SEAT_MIDDLE;
  const fuelAmount = (litres: number) => `${number(fromLitres(litres, unit))} ${unitName(unit)}`;
  const onBoard = loading.fuelL + loading.fuel2L;
  const atTakeoff = Math.max(0, onBoard - loading.taxiL);
  const stations: Line[] = [
    line(words.empty, { massKg: weighed.emptyMassKg, armM: weighed.armM }),
    line(words.pilot, { massKg: loading.pilotKg, armM: seat }),
    line(words.passenger, { massKg: loading.passengerKg, armM: seat }),
    ...(profile.rearArmM === undefined ? [] : [line(words.rear, { massKg: loading.rearKg, armM: profile.rearArmM })]),
    line(words.baggage, { massKg: loading.baggageKg, armM: profile.baggageArmM }),
  ];
  const range = (massKg: number): [number, number] => [
    limitAt(profile.cgForeM, massKg),
    limitAt(profile.cgAftM, massKg),
  ];
  return {
    result,
    limits: { takeoff: range(result.takeoff.massKg), landing: range(result.landing.massKg) },
    lines: [
      ...stations,
      line(words.zeroFuel, result.zeroFuel, true),
      line(words.fuelAtTakeoff(fuelAmount(atTakeoff)), between(result.zeroFuel, result.takeoff)),
      line(words.takeoff, result.takeoff, true),
      line(words.trip(fuelAmount(loading.tripL)), between(result.takeoff, result.landing)),
      line(words.landing, result.landing, true),
    ],
  };
}
