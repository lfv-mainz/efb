import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '../App';
import airport from '../generated/airport.json';
import contacts from '../generated/contacts.json';
import { writeStored } from '../storage';
import { en } from './en';
import { language } from './language';

const device = (tag: string) => vi.spyOn(navigator, 'language', 'get').mockReturnValue(tag);
afterEach(() => {
  location.hash = '';
});

it('follows the device: German on a German one, English on any other', () => {
  expect(language()).toBe('de');
  device('en-GB');
  expect(language()).toBe('en');
  device('fr-FR');
  expect(language()).toBe('en');
});

it('switches the whole app from the settings and remembers it', async () => {
  writeStored('efb.disclaimer.v1', true);
  location.hash = '#/einstellungen';
  render(<App />);
  await userEvent.click(screen.getByRole('radio', { name: 'English' }));
  expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Weather' })).toBeVisible();
  expect(document.documentElement.lang).toBe('en');
  expect(language()).toBe('en');
});

it('has English for every German label that comes from the data files', () => {
  const same = new Set(['PPR', 'Cloud', 'VFR', 'AIP', 'IFR', 'BFU', '112', 'ELT', 'LFV Mainz Cloud', 'AIS (DFS)', 'AIS', 'SAR Münster', 'SAR']);
  const labels = [
    ...[...airport.online, ...airport.briefing].flatMap((l) => [l.title, l.short]),
    ...airport.phones.flatMap((p) => [p.label, p.short]),
    ...contacts.groups.flatMap((g) => [g.title, ...g.entries.map((e) => e.role)]),
    ...[...contacts.emergency.calls, ...contacts.emergency.flightPlan].flatMap((c) => [c.label, c.short]),
    ...contacts.emergency.codes.map((c) => c.label),
  ];
  expect(labels.filter((label) => !same.has(label) && !(label in en.data))).toEqual([]);
});

it('keeps the English tile words as short as the grid needs', () => {
  for (const item of [...airport.online, ...airport.phones]) {
    expect((en.data[item.short] ?? item.short).replace('\u00ad', '').length).toBeLessThanOrEqual(11);
  }
});
