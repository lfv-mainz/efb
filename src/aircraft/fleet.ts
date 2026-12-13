import type { Aircraft } from '../../scripts/aircraft-schema';
import data from '../generated/aircraft.json';

export type { Aircraft };

// Validated by scripts/build-data.ts before every build and test run.
export const fleet = data as Aircraft[];
