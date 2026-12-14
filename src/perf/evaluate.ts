import { toLitres, unitName, type FuelUnit } from '../fuelUnits';
import { t } from '../i18n';
import { toNumber } from '../mb/toLoading';
import { pressureAltitude } from '../tl/calc';
import { isaTempC, tripFor, type Segment, type Setting, type Trip } from './calc';
import type { Model } from './model';
import type { Flight } from './saved';

export interface Trips {
  reserveMin: number;
  rows: { setting: Setting; trip: Trip | null }[];
}
export interface Plan {
  pressureFt: number;
  fieldPressureFt: number;
  densityFt: number | null;
  isaDeviationC: number;
  settings: Setting[];
  /** Null above the graph, undefined where the manual has nothing on it. */
  climb: Segment | null | undefined;
  descent: Segment | null | undefined;
  /** Endurance and range, or what is missing for them. */
  trips: Trips | string;
}
export interface Evaluation {
  status: string;
  plan: Plan | null;
}

const given = (text: string) => (text.trim() === '' ? NaN : toNumber(text));

// Outside these a value is a typing mistake, and a number from it would mislead.
const ranges = () =>
  [
    ['altitudeFt', 0, 14500, t().perf.altitude],
    ['qnhHpa', 850, 1100, t().tl.qnh],
    ['tempC', -40, 50, t().perf.temp],
    ['elevationFt', -1500, 14000, t().perf.elevation],
  ] as const;

function unusable(flight: Flight): string | null {
  if (flight.altitudeFt.trim() === '') return t().perf.enterAltitude;
  if (flight.tempC.trim() === '' || flight.qnhHpa.trim() === '') return t().tl.enterTemp;
  const wrong = ranges().find(([key, low, high]) => !(given(flight[key]) >= low && given(flight[key]) <= high));
  return wrong ? t().tl.checkValue(wrong[3]) : null;
}

interface TripContext {
  model: Model;
  usableFuelL: number;
  unit: FuelUnit;
  settings: Setting[];
  climb: Segment | null | undefined;
  descent: Segment | null | undefined;
}

// Where the manual says nothing, that part of the flight is counted as cruise.
const AS_CRUISE: Segment = { fuelL: 0, timeMin: 0, distanceNm: 0 };

function trips(flight: Flight, fuelText: string, context: TripContext): Trips | string {
  const { model, usableFuelL, unit, settings, climb, descent } = context;
  if (fuelText.trim() === '') return t().perf.enterFuel;
  const fuelL = toLitres(given(fuelText), unit);
  const reserveMin = given(flight.reserveMin);
  if (!(fuelL >= 0 && fuelL <= usableFuelL)) return t().tl.checkValue(t().perf.fuel(unitName(unit)));
  if (!(reserveMin >= 0 && reserveMin <= 600)) return t().tl.checkValue(t().perf.reserve);
  if (climb === null || descent === null) return t().perf.aboveChart;
  const input = {
    climb: climb ?? AS_CRUISE,
    descent: descent ?? AS_CRUISE,
    fuelL,
    reserveMin,
    rules: { ...model.fuel, page: '' },
  };
  return { reserveMin, rows: settings.map((setting) => ({ setting, trip: tripFor(setting, input) })) };
}

export function evaluate(model: Model, usableFuelL: number, flight: Flight, fuelText: string, unit: FuelUnit = 'l'): Evaluation {
  const missing = unusable(flight);
  if (missing) return { status: missing, plan: null };
  const qnh = given(flight.qnhHpa);
  const temp = given(flight.tempC);
  const pressureFt = pressureAltitude(given(flight.altitudeFt), qnh);
  const fieldPressureFt = pressureAltitude(given(flight.elevationFt), qnh);
  const isaDeviationC = temp - isaTempC(Math.max(pressureFt, 0));
  const settings = model.settings(pressureFt, temp);
  const climb = model.climb(fieldPressureFt, pressureFt, isaDeviationC);
  const descent = model.descent(pressureFt, fieldPressureFt);
  const context = { model, usableFuelL, unit, settings, climb, descent };
  return {
    status: given(flight.altitudeFt) < given(flight.elevationFt) ? t().perf.belowField : t().perf.ready(model.massKg),
    plan: {
      pressureFt,
      fieldPressureFt,
      densityFt: model.densityFt(Math.max(pressureFt, 0), temp),
      isaDeviationC,
      settings,
      climb,
      descent,
      trips: trips(flight, fuelText, context),
    },
  };
}
