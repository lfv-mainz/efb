import profiles from '../generated/loading.json';
import performance from '../generated/performance.json';
import { readStored, writeStored } from '../storage';
import { useHidden } from '../useHidden';
import { fleet } from './fleet';

// The aircraft picked last, shared by the M&B and the take-off and landing page.
const LAST_KEY = 'efb.mb.aircraft.v1';
const sorted = fleet.toSorted((a, b) => a.registration.localeCompare(b.registration));
const parseText = (raw: unknown) => (typeof raw === 'string' ? raw : null);

export const profileFor = (registration: string) =>
  profiles.find((p) => p.registrations.includes(registration));

/** What the app can do for an aircraft, decided by the data there is for it. */
export function featuresOf(a: (typeof fleet)[number]): string[] {
  const profile = a.weighing && profileFor(a.registration);
  if (!profile) return [];
  const hasCharts = performance.charts.some((chart) => chart.profiles.includes(profile.id));
  return hasCharts ? ['M&B', 'Start/Ldg'] : ['M&B'];
}

/** The whole fleet, and the part of it that can be calculated, both by callsign. */
export const allAircraft = sorted;
const calculable = sorted.filter((a) => featuresOf(a).length > 0);

export const rememberAircraft = (registration: string) => writeStored(LAST_KEY, registration);

/** The aircraft the pilot tapped last, or null before the first tap. */
export const pickedAircraft = () => readStored(LAST_KEY, parseText);

/** The aircraft to offer, and the one to show for the given address. */
export function useAircraft(registration: string | undefined) {
  const { hidden } = useHidden('efb.hidden.v1');
  // Only aircraft with loading data can be calculated, so only those are offered.
  const listed = calculable.filter((a) => !hidden.includes(a.registration));
  const last = pickedAircraft();
  const fallback = listed.find((a) => a.registration === last) ?? listed[0];
  const aircraft = registration ? fleet.find((a) => a.registration === registration) : fallback;
  return { listed, aircraft };
}
