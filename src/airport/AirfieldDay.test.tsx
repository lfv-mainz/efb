import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AirfieldDay } from './AirfieldDay';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});
const show = (iso: string) => {
  vi.setSystemTime(new Date(iso));
  render(<AirfieldDay />);
  return screen.getByRole('region', { name: /^Platz am/ });
};

it('draws the day with a legend, the window and the times of the sun', () => {
  const region = show('2026-12-14T11:00:00Z');
  expect(region).toHaveAccessibleName('Platz am 14.12.2026');
  const bar = screen.getByRole('group', { name: /^Tagesablauf/ });
  expect(bar.getAttribute('aria-label')).toContain('10:00–16:00 Betriebsleitung');
  expect(bar.getAttribute('aria-label')).toContain('ohne PPR 09:00–16:25');
  for (const word of ['Betriebsleitung', 'FoB', 'PPR / zu', 'Nacht (SS+30)', 'Rahmen = ohne PPR']) {
    expect(region.querySelector('.day-legend')).toHaveTextContent(word);
  }
  expect(region).toHaveTextContent(
    'Winterzeit · Sonnenaufgang 08:18 · Sonnenuntergang 16:25 · Nacht ab 16:55 LT (berechnet, ±2 min)',
  );
  expect(region.querySelectorAll('.day-bar .day-window')).toHaveLength(1);
});
it('says why a special day has no window', () => {
  const region = show('2026-12-25T11:00:00Z');
  expect(region).toHaveTextContent('Weihnachten: geschlossen');
  expect(region.querySelector('.day-bar .day-window')).toBeNull();
});

it('shows details only for a part that was tapped, in local time and UTC', () => {
  const region = show('2026-12-14T11:00:00Z');
  const staffed = screen.getByRole('button', { name: '10:00–16:00 Betriebsleitung' });
  expect(region.querySelector('.day-detail')).toBeNull();
  expect(staffed).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(staffed);
  expect(region.querySelector('.day-detail')).toHaveTextContent(
    '10:00–16:00 LT · Betriebsleitung (09:00–15:00 UTC, jetzt, noch 4 h)',
  );
  expect(region.querySelector('.day-detail')).toHaveTextContent('Betriebsleitung besetzt.');
  expect(staffed).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(staffed);
  expect(region.querySelector('.day-detail')).toBeNull();
});
it('explains a part of the day when it is tapped', () => {
  const region = show('2026-12-14T11:00:00Z');
  fireEvent.click(screen.getByRole('button', { name: /^16:00–16:25 FoB/ }));
  expect(region.querySelector('.day-detail')).toHaveTextContent('16:00–16:25 LT · FoB (15:00–15:25 UTC, in 4 h)');
  expect(region.querySelector('.day-detail')).toHaveTextContent('Fliegen ohne Betriebsleitung nach den Regeln unten');
  fireEvent.click(screen.getByRole('button', { name: /^06:00–.* Nacht/ }));
  expect(region.querySelector('.day-detail')).toHaveTextContent('vorbei');
});
it('says a closed day is closed', () => {
  const region = show('2026-12-25T11:00:00Z');
  fireEvent.click(screen.getByRole('button', { name: /PPR \/ zu$/ }));
  expect(region.querySelector('.day-detail')).toHaveTextContent('Heute geschlossen.');
});
it('draws a line at the time it is now', () => {
  const region = show('2026-12-14T11:00:00Z');
  // 12:00 LT on a bar from 06:00 to 22:00.
  expect(region.querySelector<HTMLElement>('.day-now')!.style.left).toBe('37.5%');
  expect(region.querySelector('.day-now')).toHaveAttribute('title', 'Jetzt 12:00 LT');
});
it('draws no line before the bar starts', () => {
  const region = show('2026-12-14T03:00:00Z');
  expect(region.querySelector('.day-now')).toBeNull();
});
