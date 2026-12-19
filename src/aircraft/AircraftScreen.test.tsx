import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { AircraftScreen } from './AircraftScreen';
import { pickedAircraft, rememberAircraft } from './selection';

/** The list of details as label and value pairs. */
const facts = () =>
  Object.fromEntries(
    screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent]),
  );
const link = (name: string) => screen.queryByRole('link', { name });

it('shows category, Pate and the weighing of an aircraft', () => {
  render(<AircraftScreen registration="D-MMZG" />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Flugzeug');
  expect(facts()).toEqual({
    Kategorie: 'Ultraleichtflugzeug',
    'ICAO-Musterkennung': 'FK9',
    'Farbe (Flugplan A/)': 'WHITE RED',
    'Ausrüstung (Flugplan Feld 10)': 'VY/S',
    'Gipfelhöhe (Flughandbuch)': '14000 ft',
    Gleitzahl: '1 : 8,5',
    Triebwerk: 'Rotax 912 ULS',
    Kraftstoff: 'Super Plus',
    Öl: 'AeroShell Sport Plus 4',
    Pate: 'Jochen Ripper',
    'Gewogen am': '29.10.2024',
    Leermasse: '351,4 kg',
    'Hebelarm leer': '0,324 m',
    Höchstabflugmasse: '600 kg',
    'Kraftstoff ausfliegbar': '57 l',
    Höchstlandemasse: '600 kg',
    'Gepäck höchstens': '20 kg',
    'Seitenwind nachgewiesen': '14 kt',
  });
});
it('shows the tanks, landing mass and crosswind from the factsheet in gallons where the gauges show them', () => {
  render(<AircraftScreen registration="D-ELHW" />);
  expect(facts()).toMatchObject({
    Tankinhalt: '58,5 US gal, davon 56 US gal ausfliegbar',
    'Bis zu den Tabs': '26 US gal ausfliegbar',
    Höchstlandemasse: '1428,8 kg',
    'Gepäck höchstens': '59 kg',
    'Seitenwind nachgewiesen': '20 kt',
  });
});
it('names the coolant of the Rotax engines', () => {
  render(<AircraftScreen registration="D-EWER" />);
  expect(facts().Kühlmittel).toMatch(/^EVANS NPG\+/);
  expect(screen.getByText(/Winterkit: Start nur bis 15 °C/)).toBeVisible();
});
it('shows the procedures of the club factsheet on a page of their own', () => {
  render(<AircraftScreen registration="D-ETIK" />);
  expect(screen.getByRole('heading', { level: 2, name: 'Verfahren' })).toBeVisible();
  expect(screen.getByRole('heading', { level: 3, name: 'Kurzstart' })).toBeVisible();
  expect(screen.getByText('Vergaservorwärmung aus', { exact: false })).toBeVisible();
});
it('heads every printed page with the time it was made and which of how many it is', () => {
  render(<AircraftScreen registration="D-ETIK" />);
  const lines = [...document.querySelectorAll('.page-line')].map((line) => line.textContent);
  expect(lines).toHaveLength(3);
  lines.forEach((line, i) =>
    expect(line).toMatch(
      new RegExp(
        `^D-ETIK · Erstellt \\d{2}\\.\\d{2}\\.\\d{4}, \\d{2}:\\d{2} LT \\(\\d{2}:\\d{2} UTC\\) · Seite ${i + 1} / 3$`,
      ),
    ),
  );
});
it('leaves the procedures page out where there is no factsheet', () => {
  render(<AircraftScreen registration="D-EUPS" />);
  expect(screen.queryByRole('heading', { name: 'Verfahren' })).toBeNull();
  expect(document.querySelectorAll('.page-line')).toHaveLength(2);
});
it('links to the documents, the website and the pages there are for this aircraft', () => {
  render(<AircraftScreen registration="D-MMZG" />);
  expect(link('Unterlagen')).toHaveAttribute('href', expect.stringContaining('lfv-mainz.cloud'));
  expect(link('Unterlagen')).toHaveAttribute('target', '_blank');
  expect(link('Webseite')).toHaveAttribute('href', 'https://edfz.de/flugzeuge/d-mmzg-fk9-mk-vi/');
  expect(link('M&B')).toHaveAttribute('href', '#/mb/D-MMZG');
  // The speeds are on this page now.
  expect(link('Speeds')).toBeNull();
  expect(screen.getByRole('heading', { level: 2, name: 'Speeds' })).toBeVisible();
});
it('leaves out what there is nothing for', () => {
  render(<AircraftScreen registration="D-MMZI" />);
  expect(facts()).not.toHaveProperty('Gewogen am');
  expect(link('M&B')).toBeNull();
});
it('makes the aircraft in the address the one of the whole app', () => {
  rememberAircraft('D-EUPS');
  render(<AircraftScreen registration="D-MMZI" />);
  expect(pickedAircraft()).toBe('D-MMZI');
});
it('shows the aircraft chosen last without one in the address', () => {
  rememberAircraft('D-EUPS');
  render(<AircraftScreen />);
  expect(facts().Triebwerk).toBe('Lycoming O-360-A');
});
it('says so when there is no such aircraft', () => {
  render(<AircraftScreen registration="D-XXXX" />);
  expect(screen.getByText('Flugzeug nicht gefunden')).toBeVisible();
});

it.each([
  ['D-EUKS', 'Rotax 912 S3', 'XPS 5W50'],
  ['D-EZHS', 'Rotax 912 iSc3', 'XPS 5W50'],
  ['D-MMZG', 'Rotax 912 ULS', 'AeroShell Sport Plus 4'],
  ['D-ETIK', 'Lycoming O-320-D3G', 'SAE 15W-50'],
  ['D-ELHW', 'Lycoming IO-390-C3B6', 'SAE 15W-50'],
  ['D-EUMZ', 'Continental IO-360-ES', 'SAE 15W-50'],
  ['D-EUPS', 'Lycoming O-360-A', 'SAE 15W-50'],
])('shows engine and oil of %s', (registration, engine, oil) => {
  render(<AircraftScreen registration={registration} />);
  expect(facts()).toMatchObject({ Triebwerk: engine, Öl: oil });
});
it.each([
  ['D-EUKS', 'Super Plus'],
  ['D-MMZG', 'Super Plus'],
  ['D-EUPS', 'AVGAS 100LL'],
  ['D-ETIK', 'AVGAS 100LL'],
])('names the one fuel to fill into %s', (registration, fuel) => {
  render(<AircraftScreen registration={registration} />);
  expect(facts().Kraftstoff).toBe(fuel);
});
it('warns not to mix the oils', () => {
  render(<AircraftScreen registration="D-EWER" />);
  expect(screen.getByText(/Nicht mit AeroShell Plus 4 mischen/)).toBeVisible();
});
it('leaves the oil out where it is not known', () => {
  render(<AircraftScreen registration="D-MMZI" />);
  expect(facts()).not.toHaveProperty('Öl');
});
