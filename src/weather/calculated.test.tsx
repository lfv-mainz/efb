import { expect, it, describe } from 'vitest';
import { cloudBaseFt } from './cloudBase';
import { daylight } from './sun';
import { render, screen } from '@testing-library/react';
import { DaylightCells } from './Daylight';

describe('cloudBase', () => {
  const at = (value: number) => ({ value, station: 's', distanceM: 0 });

  it.each([
    [7.5, 5.8, 700],
    [20, 10, 4000],
    [5, 5, 0],
    [5, 5.3, 0],
  ])('estimates the base for %s and %s', (temperature, dewPoint, feet) =>
    expect(cloudBaseFt(at(temperature), at(dewPoint))).toBe(feet),
  );
  it('gives no estimate when a value is missing', () => {
    expect(cloudBaseFt(null, at(5))).toBeNull();
    expect(cloudBaseFt(at(5), null)).toBeNull();
  });
});

describe('sun', () => {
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
});

describe('Daylight', () => {
  const cell = (label: string) => screen.getByText(label).parentElement!;

  it('shows local times with UTC, without counting down', () => {
    render(<DaylightCells time={new Date('2026-12-13T13:00:00Z')} />);
    expect(cell('Sonnenaufgang')).toHaveTextContent(/08:\d\d LCL.*07:\d\d UTC/);
    expect(cell('Sonnenuntergang')).toHaveTextContent(/16:\d\d LCL.*15:\d\d UTC/);
    expect(cell('Dämmerung bis')).toHaveTextContent(/1[67]:\d\d LCL.*1[56]:\d\d UTC$/);
  });
});
