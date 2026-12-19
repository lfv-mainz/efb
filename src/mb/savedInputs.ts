import { fuelUnitFor, profileFor } from '../aircraft/selection';
import { fromLitres, unitSuffix } from '../fuelUnits';
import { number } from '../i18n/format';
import { readStored } from '../storage';
import { useStored } from '../useStored';

const KEYS = ['pilotKg', 'passengerKg', 'baggageKg', 'fuelL', 'tripL'] as const;

// Added later, so values saved before still load.
const LATER = ['rearLeftKg', 'rearRightKg', 'fuel2L', 'taxiL'] as const;

export type Inputs = Record<(typeof KEYS)[number] | (typeof LATER)[number], string>;

export const EMPTY: Inputs = {
  pilotKg: '',
  passengerKg: '',
  rearLeftKg: '',
  rearRightKg: '',
  baggageKg: '',
  fuelL: '',
  fuel2L: '',
  tripL: '',
  taxiL: '',
};

/** Nothing entered, but the aircraft's taxi fuel filled in. */
export const emptyFor = (registration: string): Inputs => {
  const profile = profileFor(registration);
  const taxiL = profile ? number(fromLitres(profile.taxiL, fuelUnitFor(registration))) : '';
  return { ...EMPTY, taxiL };
};

// There used to be one field for both rear seats; what was typed there goes to the left one.
const parseInputs =
  (empty: Inputs) =>
  (raw: unknown): Inputs | null => {
    if (typeof raw !== 'object' || raw === null) return null;
    const { rearKg, ...stored } = raw as Record<string, unknown>;
    if (!KEYS.every((key) => typeof stored[key] === 'string')) return null;
    const former = typeof rearKg === 'string' ? { rearLeftKg: rearKg } : {};
    return { ...empty, ...former, ...(stored as Partial<Inputs>) };
  };

export const keyFor = (registration: string) =>
  `efb.mb.loading.v1.${registration}${unitSuffix(fuelUnitFor(registration))}`;

export const readInputs = (registration: string) =>
  readStored(keyFor(registration), parseInputs(emptyFor(registration)));

// What was typed stays on this device, separately for each aircraft.
export const useSavedInputs = (registration: string) => {
  const empty = emptyFor(registration);
  return useStored(keyFor(registration), parseInputs(empty), empty);
};
