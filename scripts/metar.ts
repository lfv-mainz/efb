import { z } from 'zod';
import type { MetarFile } from '../src/metar/data';

export const sourceFor = (ids: string[]): string =>
  `https://aviationweather.gov/api/data/metar?ids=${ids.join(',')}&format=json`;

// Includes the 05:58 run, so that reports are there at 06:00.
const FIRST_MINUTE = 5 * 60 + 55;
// A few minutes of grace, because GitHub often starts scheduled jobs late.
const LAST_MINUTE = 20 * 60 + 15;

const berlin = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function inServiceHours(now: Date): boolean {
  const [hours = 0, minutes = 0] = berlin.format(now).split(':').map(Number);
  const minuteOfDay = hours * 60 + minutes;
  return minuteOfDay >= FIRST_MINUTE && minuteOfDay <= LAST_MINUTE;
}

const response = z
  .array(z.object({ icaoId: z.string(), obsTime: z.number(), rawOb: z.string().min(1) }))
  .min(1);

/** `ids` also sets the order of the reports. */
export function toMetarFile(json: unknown, now: Date, ids: string[]): MetarFile {
  return {
    fetchedAt: now.toISOString(),
    reports: response
      .parse(json)
      .toSorted((a, b) => ids.indexOf(a.icaoId) - ids.indexOf(b.icaoId))
      .map((item) => ({
        station: item.icaoId,
        raw: item.rawOb,
        observedAt: new Date(item.obsTime * 1000).toISOString(),
      })),
  };
}
