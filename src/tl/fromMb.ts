import { calculate, type Weighed } from '../mb/calc';
import { readInputs } from '../mb/savedInputs';
import { toLoading } from '../mb/toLoading';
import type { LoadingProfile } from '../../scripts/loading-schema';

const text = (kg: number) => String(Math.round(kg * 10) / 10).replace('.', ',');

/** Take-off and landing mass of the loading entered in M&B, what is wrong with it, or null without one. */
export function massesFromMb(
  registration: string,
  profile: LoadingProfile,
  weighed: Weighed,
): { takeoffKg: string; landingKg: string } | { problems: string[] } | null {
  const inputs = readInputs(registration);
  if (!inputs) return null;
  const loading = toLoading(inputs);
  const { takeoff, landing, problems } = calculate(profile, weighed, loading);
  if (!(loading.pilotKg > 0)) return null;
  // What M&B does not accept is not flown, so there is nothing to work out distances for.
  if (problems.length > 0) return { problems };
  return { takeoffKg: text(takeoff.massKg), landingKg: text(landing.massKg) };
}
