import type { Measure } from './report';

// Rule of thumb: the base of cumulus clouds rises by about 400 ft per degree of spread.
const FEET_PER_DEGREE = 400;

export function cloudBaseFt(temperature: Measure, dewPoint: Measure): number | null {
  if (!temperature || !dewPoint) return null;
  const spread = Math.max(0, temperature.value - dewPoint.value);
  return Math.round((spread * FEET_PER_DEGREE) / 100) * 100;
}
