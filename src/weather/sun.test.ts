import { expect, it } from 'vitest';
import { daylight } from './sun';

const berlin = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
const at = (iso: string) => {
  const d = daylight(new Date(iso));
  return [d.sunrise, d.sunset, d.duskEnd].map((t) => berlin.format(t));
};
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

// Published times for Mainz, to a few minutes.
it.each([
  ['2026-12-13T10:00:00Z', ['08:16', '16:24', '17:03']],
  ['2026-06-21T10:00:00Z', ['05:19', '21:39', '22:21']],
])('gives sunrise, sunset and the end of civil twilight in Finthen on %s', (day, expected) => {
  at(day).forEach((time, i) => expect(Math.abs(minutes(time) - minutes(expected[i]!))).toBeLessThanOrEqual(5));
});

it('takes the calendar day in Germany, also shortly after midnight', () => {
  const late = daylight(new Date('2026-12-13T23:30:00Z'));
  expect(late.sunrise.toISOString().slice(0, 10)).toBe('2026-12-14');
});
