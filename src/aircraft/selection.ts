import type { FuelUnit } from '../fuelUnits';
import { profiles } from '../mb/profiles';
import cruiseTables from '../generated/cruise-tables.json';
import distanceTables from '../generated/distances.json';
import { modelFor } from '../perf/model';
import { sheetFor } from '../speeds/sheets';
import { distancesFor } from '../tl/models';
import { readStored, writeStored } from '../storage';
import { useHidden } from '../useHidden';
import { fleet } from './fleet';

// The aircraft picked last, shared by the M&B and the take-off and landing page.
const LAST_KEY = 'efb.mb.aircraft.v1';
const sorted = fleet.toSorted((a, b) => a.registration.localeCompare(b.registration));
const named = [...distanceTables, ...cruiseTables] as { profile?: string; profiles?: string[]; registrations?: string[] }[];
const unweighed = (registration: string) => {
  const entry = named.find((x) => x.registrations?.includes(registration));
  return entry?.profile ?? entry?.profiles?.[0];
};
const parseText = (raw: unknown) => (typeof raw === 'string' ? raw : null);

export const fuelUnitFor = (registration: string): FuelUnit => profileFor(registration)?.fuelUnit ?? 'l';

export const profileFor = (registration: string) =>
  profiles.find((p) => p.registrations.includes(registration));

/** The data an aircraft's performance is read from: its loading profile's, or what names it. */
export function typeFor(registration: string): string | undefined {
  const a = fleet.find((x) => x.registration === registration);
  if (a?.withoutFigures) return undefined;
  const profile = a?.weighing ? profileFor(registration) : undefined;
  return profile?.id ?? unweighed(registration);
}

/** What the app can do for an aircraft, decided by the data there is for it. */
export function featuresOf(a: (typeof fleet)[number]): string[] {
  const profile = a.weighing && !a.withoutFigures ? profileFor(a.registration) : undefined;
  const type = typeFor(a.registration);
  const hasCharts = type !== undefined && distancesFor(type) !== undefined;
  const hasCruise = type !== undefined && modelFor(type) !== undefined;
  // Only M&B needs a weighing; the rest may be there without it.
  return [
    ...(profile ? ['M&B'] : []),
    ...(hasCharts ? ['Start/Ldg'] : []),
    ...(hasCruise ? ['Leistung'] : []),
    ...(sheetFor(a.registration) ? ['Speeds'] : []),
  ];
}

/** The whole fleet, and the part of it that can be calculated, both by callsign. */
export const allAircraft = sorted;
const calculable = sorted.filter((a) => featuresOf(a).length > 0);

export const rememberAircraft = (registration: string) => writeStored(LAST_KEY, registration);

/** The aircraft the pilot tapped last, or null before the first tap. */
export const pickedAircraft = () => readStored(LAST_KEY, parseText);

/** The aircraft to offer, and the one to show for the given address. */
export function useAircraft(registration: string | undefined, feature: 'M&B' | 'Start/Ldg' | 'Leistung' | 'Speeds' = 'M&B') {
  const { hidden } = useHidden('efb.hidden.v1');
  // Only aircraft with loading data can be calculated, so only those are offered.
  const listed = calculable.filter((a) => !hidden.includes(a.registration) && featuresOf(a).includes(feature));
  const last = pickedAircraft();
  const fallback = listed.find((a) => a.registration === last) ?? listed[0];
  const aircraft = registration ? fleet.find((a) => a.registration === registration) : fallback;
  return { listed, aircraft };
}
