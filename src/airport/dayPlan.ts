import type { Airport } from '../../scripts/pages-schema';
import { daylight } from '../weather/sun';

export type Status = 'staffed' | 'fob' | 'ppr' | 'night';
/** Times are minutes after midnight, local time at the airfield. */
export interface Span {
  from: number;
  to: number;
}
export type Segment = Span & { status: Status };

/** What the graphic shows: 06:00 to 22:00. */
export const AXIS: Span = { from: 6 * 60, to: 22 * 60 };
const NIGHT_AFTER_SUN_MIN = 30;

const inGermany = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Berlin',
  dateStyle: 'short',
  timeStyle: 'short',
});
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
export const localMinutes = (date: Date) => minutes(inGermany.format(date).slice(11));
/** German summer time: noon UTC is 14:00 there, in winter 13:00. */
const isSummer = (isoDate: string) => localMinutes(new Date(`${isoDate}T12:00:00Z`)) === 14 * 60;

function segments(statusAt: (minute: number) => Status, edges: number[]): Segment[] {
  const inside = edges.filter((edge) => edge > AXIS.from && edge < AXIS.to);
  const points = [...new Set([AXIS.from, ...inside, AXIS.to])].toSorted((a, b) => a - b);
  return points.slice(1).reduce<Segment[]>((done, to, index) => {
    const from = points[index]!;
    const status = statusAt(from);
    const last = done.at(-1);
    return last?.status === status ? [...done.slice(0, -1), { ...last, to }] : [...done, { from, to, status }];
  }, []);
}

export function airfieldDay(now: Date, hours: Airport['hours']) {
  const date = inGermany.format(now).slice(0, 10);
  const season = isSummer(date) ? ('summer' as const) : ('winter' as const);
  const { open, staffedFrom, staffedTo, latest } = hours[season];
  const { sunrise, sunset } = daylight(now);
  const nightUntil = localMinutes(sunrise) - NIGHT_AFTER_SUN_MIN;
  const nightFrom = localMinutes(sunset) + NIGHT_AFTER_SUN_MIN;
  const special = hours.special.find((day) => day.dates.includes(date.slice(5))) ?? null;
  const opens = minutes(open);
  const closes = Math.min(localMinutes(sunset), latest ? minutes(latest) : Infinity);
  const window: Span | null = special ? null : { from: opens, to: closes };
  const [from, to] = [minutes(staffedFrom), minutes(staffedTo)];
  const statusAt = (minute: number): Status => {
    if (window && minute >= window.from && minute < window.to) return minute >= from && minute < to ? 'staffed' : 'fob';
    return minute < nightUntil || minute >= nightFrom ? 'night' : 'ppr';
  };
  return {
    date,
    season,
    sunrise,
    sunset,
    nightFrom: new Date(sunset.getTime() + NIGHT_AFTER_SUN_MIN * 60_000),
    special: special?.status ?? null,
    specialName: special?.name ?? null,
    window,
    segments: segments(statusAt, [opens, closes, from, to, nightUntil, nightFrom]),
  };
}
