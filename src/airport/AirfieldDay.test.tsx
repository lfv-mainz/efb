import { render, screen } from '@testing-library/react';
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
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('10:00–16:00 Betriebsleitung');
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('ohne PPR 09:00–16:25');
  for (const word of ['Betriebsleitung', 'FoB', 'PPR / zu', 'Nacht (SS+30)', 'Rahmen = ohne PPR']) {
    expect(region).toHaveTextContent(word);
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
