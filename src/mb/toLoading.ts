import type { Loading } from './calc';
import type { Inputs } from './savedInputs';

// The pilot is not asked: both seats count as in the middle of their travel.
const SEAT_MIDDLE = 0.5;

/** Empty means zero; anything that is not a number becomes NaN and is reported. */
export const toNumber = (text: string) => (text.trim() === '' ? 0 : Number(text.trim().replace(',', '.')));

export const toLoading = (text: Inputs): Loading => ({
  pilotKg: toNumber(text.pilotKg),
  pilotSeat: SEAT_MIDDLE,
  passengerKg: toNumber(text.passengerKg),
  passengerSeat: SEAT_MIDDLE,
  rearKg: toNumber(text.rearKg),
  baggageKg: toNumber(text.baggageKg),
  fuelL: toNumber(text.fuelL),
  fuel2L: toNumber(text.fuel2L),
  tripL: toNumber(text.tripL),
});
