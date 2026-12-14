import { useState } from 'react';
import { readStored, writeStored } from '../storage';

const KEYS = ['pilotKg', 'passengerKg', 'baggageKg', 'fuelL', 'tripL'] as const;

// Added later, so values saved before still load.
const LATER = ['rearKg', 'fuel2L'] as const;

export type Inputs = Record<(typeof KEYS)[number] | (typeof LATER)[number], string>;

export const EMPTY: Inputs = { pilotKg: '', passengerKg: '', rearKg: '', baggageKg: '', fuelL: '', fuel2L: '', tripL: '' };

const parseInputs = (raw: unknown): Inputs | null =>
  typeof raw === 'object' &&
  raw !== null &&
  KEYS.every((key) => typeof (raw as Record<string, unknown>)[key] === 'string')
    ? { ...EMPTY, ...(raw as Partial<Inputs>) }
    : null;

const keyFor = (registration: string) => `efb.mb.loading.v1.${registration}`;

export const readInputs = (registration: string) => readStored(keyFor(registration), parseInputs);

// What was typed stays on this device, separately for each aircraft.
export function useSavedInputs(registration: string) {
  const [inputs, setInputs] = useState(() => readInputs(registration) ?? EMPTY);

  const update = (next: Inputs) => {
    writeStored(keyFor(registration), next);
    setInputs(next);
  };

  return [inputs, update] as const;
}
