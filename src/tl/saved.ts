import { readStored } from '../storage';
import { useStored } from '../useStored';

export interface Masses {
  takeoffKg: string;
  landingKg: string;
  /** What M&B said when the masses were taken over; empty if they never were. */
  fromMb: string;
}
export interface Conditions {
  /** Empty: chosen by the wind. */
  runway: string;
  /** Only used with another airfield: magnetic heading, length and elevation. */
  otherHeadingDeg: string;
  otherLengthM: string;
  otherElevationFt: string;
  windDirectionDeg: string;
  windKt: string;
  gustKt: string;
  tempC: string;
  qnhHpa: string;
  grass: boolean;
  wet: boolean;
  safety: boolean;
  /** When wind, temperature and QNH are from (ISO); empty while none are entered. */
  asOf: string;
}

/** Accepts a stored object only if it has every field of the template, with the same type. */
const shapedLike =
  <T extends object>(template: T) =>
  (raw: unknown): T | null =>
    typeof raw === 'object' &&
    raw !== null &&
    Object.entries(template).every(([key, value]) => typeof (raw as Record<string, unknown>)[key] === typeof value)
      ? (raw as T)
      : null;

export const NO_MASSES: Masses = { takeoffKg: '', landingKg: '', fromMb: '' };
export const START: Conditions = {
  runway: '',
  otherHeadingDeg: '',
  otherLengthM: '',
  otherElevationFt: '',
  windDirectionDeg: '',
  windKt: '',
  gustKt: '',
  tempC: '',
  qnhHpa: '',
  grass: false,
  wet: false,
  safety: true,
  asOf: '',
};
export const massesKey = (registration: string) => `efb.tl.masses.v1.${registration}`;
export const CONDITIONS_KEY = 'efb.tl.conditions.v4';

/** What was last entered on the take-off and landing page for this aircraft. */
export const readSavedTl = (registration: string) => ({
  masses: readStored(massesKey(registration), shapedLike(NO_MASSES)) ?? NO_MASSES,
  conditions: readStored(CONDITIONS_KEY, shapedLike(START)) ?? START,
});

/** What is stored under the key, or the template while nothing usable is. */
export const readSaved = <T extends object>(key: string, initial: T): T =>
  readStored(key, shapedLike(initial)) ?? initial;

export function useSaved<T extends object>(key: string, initial: T) {
  const [value, setValue] = useStored(key, shapedLike(initial), initial);
  const update = (patch: Partial<T>) => setValue((previous) => ({ ...previous, ...patch }));
  return [value, update] as const;
}
