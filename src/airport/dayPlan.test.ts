import { describe, expect, it } from 'vitest';
import { airport } from '../data';
import { airfieldDay } from './dayPlan';

const at = (iso: string) => airfieldDay(new Date(iso), airport.hours);
const hhmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const bar = (iso: string) => at(iso).segments.map((s) => `${hhmm(s.from)}-${hhmm(s.to)} ${s.status}`);
const window = (iso: string) => {
  const { window } = at(iso);
  return window && `${hhmm(window.from)}-${hhmm(window.to)}`;
};

describe('airfieldDay', () => {
  it('splits a winter day, open until sunset and night from half an hour later', () => {
    expect(bar('2026-12-14T11:00:00Z')).toEqual([
      '06:00-07:48 night',
      '07:48-09:00 ppr',
      '09:00-10:00 fob',
      '10:00-16:00 staffed',
      '16:00-16:25 fob',
      '16:25-16:55 ppr',
      '16:55-22:00 night',
    ]);
    expect(window('2026-12-14T11:00:00Z')).toBe('09:00-16:25');
    expect(at('2026-12-14T11:00:00Z').season).toBe('winter');
  });
  it('closes a summer day at 20:00 although the sun is still up', () => {
    expect(bar('2026-06-21T10:00:00Z')).toEqual([
      '06:00-08:00 ppr',
      '08:00-10:00 fob',
      '10:00-18:00 staffed',
      '18:00-20:00 fob',
      '20:00-22:00 ppr',
    ]);
    expect(at('2026-06-21T10:00:00Z').season).toBe('summer');
  });
  it('is closed at Christmas, with no window', () => {
    expect(at('2026-12-25T11:00:00Z').special).toBe('closed');
    expect(bar('2026-12-25T11:00:00Z').map((s) => s.split(' ')[1])).toEqual(['night', 'ppr', 'night']);
    expect(window('2026-12-25T11:00:00Z')).toBeNull();
  });
  it('is PPR only over New Year', () => {
    expect(at('2026-12-31T11:00:00Z').special).toBe('ppr');
    expect(at('2027-01-01T11:00:00Z').special).toBe('ppr');
    expect(window('2027-01-01T11:00:00Z')).toBeNull();
    expect(at('2027-01-02T11:00:00Z').special).toBeNull();
  });
  it('takes the date at the airfield, not the one in UTC', () => {
    expect(at('2026-12-23T23:30:00Z').special).toBe('closed');
  });
});
