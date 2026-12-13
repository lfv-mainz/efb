import { calculate, type Weighed } from '../mb/calc';
import { readInputs } from '../mb/savedInputs';
import { toLoading } from '../mb/toLoading';
import type { LoadingProfile } from '../../scripts/loading-schema';

const text = (kg: number) => String(Math.round(kg * 10) / 10).replace('.', ',');

/** Take-off and landing mass of the loading entered in M&B, if there is one. */
export function massesFromMb(registration: string, profile: LoadingProfile, weighed: Weighed) {
  const inputs = readInputs(registration);
  if (!inputs) return null;
  const loading = toLoading(inputs);
  const { takeoff, landing } = calculate(profile, weighed, loading);
  if (!(loading.pilotKg > 0) || !Number.isFinite(takeoff.massKg) || !Number.isFinite(landing.massKg)) return null;
  return { takeoffKg: text(takeoff.massKg), landingKg: text(landing.massKg) };
}
