import type { FuelUnit } from '../fuelUnits';
import { fleet, loadingProfiles, speedSheets, type Aircraft } from '../data';
import { modelFor } from '../perf/model';
import { distancesFor } from '../tl/models';
import { readStored, writeStored } from '../storage';
import { useEffect, useSyncExternalStore } from 'react';
import { useHidden } from '../useHidden';

/** The pages that need an aircraft, named like their tabs. */
export type Feature = 'mb' | 'tl' | 'perf' | 'speeds';

const LAST_KEY = 'efb.mb.aircraft.v1';
const sorted = fleet.toSorted((a, b) => a.registration.localeCompare(b.registration));
const parseText = (raw: unknown) => (typeof raw === 'string' ? raw : null);

/** The data an aircraft's figures are read from; none while it is listed without them. */
export function typeFor(registration: string): string | undefined {
  const a = fleet.find((x) => x.registration === registration);
  return a?.withoutFigures ? undefined : a?.dataType;
}

export const profileFor = (registration: string) => {
  const type = typeFor(registration);
  return loadingProfiles.find((p) => p.id === type);
};

export const fuelUnitFor = (registration: string): FuelUnit => profileFor(registration)?.fuelUnit ?? 'l';

export const sheetFor = (registration: string) => {
  const type = typeFor(registration);
  return type === undefined ? undefined : speedSheets.find((s) => s.dataTypes.includes(type));
};

/** What the app can do for an aircraft, decided by the data there is for it. */
export function featuresOf(a: Aircraft): Feature[] {
  const type = typeFor(a.registration);
  if (type === undefined) return [];
  // Only M&B needs a weighing; the rest may be there without it.
  const has: Record<Feature, boolean> = {
    mb: a.weighing !== null && profileFor(a.registration) !== undefined,
    tl: distancesFor(type) !== undefined,
    perf: modelFor(type) !== undefined,
    speeds: sheetFor(a.registration) !== undefined,
  };
  return (Object.keys(has) as Feature[]).filter((feature) => has[feature]);
}

/** The whole fleet, by callsign. */
export const allAircraft = sorted;

// One aircraft for the whole app, chosen in the top bar. The key is the one M&B always used,
// so the choice of installed apps carries over.
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Makes this the aircraft of every page. */
export function chooseAircraft(registration: string) {
  if (pickedAircraft() === registration) return;
  writeStored(LAST_KEY, registration);
  listeners.forEach((listener) => listener());
}
/** Kept for pages that take the callsign from the address. */
export const rememberAircraft = chooseAircraft;

/** The aircraft chosen last, or null before the first choice. */
export const pickedAircraft = () => readStored(LAST_KEY, parseText);

/** The callsign chosen, kept up to date wherever it is changed. */
export const usePicked = () => useSyncExternalStore(subscribe, pickedAircraft);

/**
 * The aircraft of the app and the ones to choose from. A callsign in the address wins and becomes
 * the choice; without one, the last choice, else the first aircraft shown.
 */
export function useAircraft(registration?: string) {
  const { hidden } = useHidden('efb.hidden.v1');
  const picked = usePicked();
  const listed = sorted.filter((a) => !hidden.includes(a.registration));
  // An aircraft hidden in the settings is not kept as the choice.
  const aircraft = registration
    ? fleet.find((a) => a.registration === registration)
    : (listed.find((a) => a.registration === picked) ?? listed[0]);
  useEffect(() => {
    if (registration && fleet.some((a) => a.registration === registration)) chooseAircraft(registration);
  }, [registration]);
  return { listed, aircraft };
}
