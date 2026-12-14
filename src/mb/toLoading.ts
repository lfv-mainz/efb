import { toLitres, type FuelUnit } from '../fuelUnits';
import type { Loading } from './calc';
import type { Inputs } from './savedInputs';

// The pilot is not asked: both seats count as in the middle of their travel.
const SEAT_MIDDLE = 0.5;

/** Empty means zero; anything that is not a number becomes NaN and is reported. */
export const toNumber = (text: string) => (text.trim() === '' ? 0 : Number(text.trim().replace(',', '.')));

// Added up for the calculation; a negative weight must not disappear in the sum.
const together = (...weights: number[]) =>
  weights.every((weight) => weight >= 0) ? weights.reduce((sum, weight) => sum + weight, 0) : Number.NaN;

export const toLoading = (text: Inputs, unit: FuelUnit = 'l'): Loading => ({
  pilotKg: toNumber(text.pilotKg),
  pilotSeat: SEAT_MIDDLE,
  passengerKg: toNumber(text.passengerKg),
  passengerSeat: SEAT_MIDDLE,
  rearKg: together(toNumber(text.rearLeftKg), toNumber(text.rearRightKg)),
  baggageKg: toNumber(text.baggageKg),
  fuelL: toLitres(toNumber(text.fuelL), unit),
  fuel2L: toLitres(toNumber(text.fuel2L), unit),
  tripL: toLitres(toNumber(text.tripL), unit),
});
