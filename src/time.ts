const STALE_AFTER_MIN = 60;
// A time in the future means a wrong device clock: do not call it fresh.
const MAX_CLOCK_SKEW_MIN = 5;

export const minutesSince = (iso: string, now: Date): number =>
  Math.floor((now.getTime() - Date.parse(iso)) / 60_000);

export function isOld(iso: string, now: Date): boolean {
  const age = minutesSince(iso, now);
  return age > STALE_AFTER_MIN || age < -MAX_CLOCK_SKEW_MIN;
}
