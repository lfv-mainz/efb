import { fuelUnitFor } from '../aircraft/selection';
import { unitSuffix } from '../fuelUnits';
import { readStored } from '../storage';
import { useStored } from '../useStored';

const KEYS = ['pilotKg', 'passengerKg', 'baggageKg', 'fuelL', 'tripL'] as const;

// Added later, so values saved before still load.
const LATER = ['rearLeftKg', 'rearRightKg', 'fuel2L'] as const;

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
};

// There used to be one field for both rear seats; what was typed there goes to the left one.
const parseInputs = (raw: unknown): Inputs | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  const { rearKg, ...stored } = raw as Record<string, unknown>;
  if (!KEYS.every((key) => typeof stored[key] === 'string')) return null;
  const former = typeof rearKg === 'string' ? { rearLeftKg: rearKg } : {};
  return { ...EMPTY, ...former, ...(stored as Partial<Inputs>) };
};

const keyFor = (registration: string) => `efb.mb.loading.v1.${registration}${unitSuffix(fuelUnitFor(registration))}`;

export const readInputs = (registration: string) => readStored(keyFor(registration), parseInputs);

// What was typed stays on this device, separately for each aircraft.
export const useSavedInputs = (registration: string) => useStored(keyFor(registration), parseInputs, EMPTY);
