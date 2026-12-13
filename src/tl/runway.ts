import data from '../generated/performance.json';
import { toNumber } from '../mb/toLoading';
import { windComponents } from './calc';
import type { Conditions } from './saved';

export const runways = data.runways;

// Without wind the usual westerly direction.
const USUAL = '25';

export const OTHER = 'other';

const entered = (text: string) => (text.trim() === '' ? NaN : toNumber(text));

/** The tapped runway, otherwise the one of EDFZ with the most headwind. */
export function runwayFor(c: Conditions) {
  if (c.runway === OTHER) {
    return {
      id: OTHER,
      headingDeg: entered(c.otherHeadingDeg),
      lengthM: entered(c.otherLengthM),
      elevationFt: entered(c.otherElevationFt),
    };
  }
  const chosen = runways.find((r) => r.id === c.runway);
  if (chosen) return chosen;
  const usual = runways.find((r) => r.id === USUAL) ?? runways[0]!;
  const speed = toNumber(c.windKt);
  const direction = c.windDirectionDeg.trim() === '' ? NaN : toNumber(c.windDirectionDeg);
  if (!(speed > 0) || !Number.isFinite(direction)) return usual;
  const headwind = (heading: number) => windComponents(direction, speed, heading).headwindKt;
  return runways.reduce((best, r) => (headwind(r.headingDeg) > headwind(best.headingDeg) ? r : best), usual);
}
