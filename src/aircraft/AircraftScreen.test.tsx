import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SpeedsScreen } from '../speeds/SpeedsScreen';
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
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('D-MMZG');
  expect(facts()).toEqual({
    Kategorie: 'Ultraleichtflugzeug',
    Triebwerk: 'Rotax 912 ULS',
    Kraftstoff: 'Super Plus',
    Öl: 'AeroShell Sport Plus 4',
    Pate: 'Jochen Ripper',
    'Gewogen am': '29.10.2024',
    Leermasse: '351,4 kg',
    'Hebelarm leer': '0,324 m',
    Höchstabflugmasse: '600 kg',
  });
});
it('links to the documents, the website and the pages there are for this aircraft', () => {
  render(<AircraftScreen registration="D-MMZG" />);
  expect(link('Unterlagen')).toHaveAttribute('href', expect.stringContaining('lfv-mainz.cloud'));
  expect(link('Unterlagen')).toHaveAttribute('target', '_blank');
  expect(link('Webseite')).toHaveAttribute('href', 'https://edfz.de/flugzeuge/d-mmzg-fk9-mk-vi/');
  expect(link('M&B')).toHaveAttribute('href', '#/mb/D-MMZG');
  expect(link('Speeds')).toHaveAttribute('href', '#/speeds/D-MMZG');
});
it('leaves out what there is nothing for', () => {
  render(<AircraftScreen registration="D-MMZI" />);
  expect(facts()).not.toHaveProperty('Gewogen am');
  expect(link('M&B')).toBeNull();
});
it('offers every aircraft, also one without figures', () => {
  render(<AircraftScreen />);
  const chips = within(screen.getByRole('navigation', { name: 'Flugzeug' })).getAllByRole('link');
  expect(chips).toHaveLength(12);
  expect(chips.at(-1)).toHaveAttribute('href', '#/steckbrief/D-MMZI');
});
it('does not change the aircraft the emergency page calls out', () => {
  rememberAircraft('D-EUPS');
  render(<AircraftScreen registration="D-MMZI" />);
  expect(pickedAircraft()).toBe('D-EUPS');
});
it('says so when there is no such aircraft', () => {
  render(<AircraftScreen registration="D-XXXX" />);
  expect(screen.getByText('Flugzeug nicht gefunden')).toBeVisible();
});
it('is one tap away from the callsign on the other pages', () => {
  render(<SpeedsScreen registration="D-EUPS" />);
  expect(link('Steckbrief D-EUPS')).toHaveAttribute('href', '#/steckbrief/D-EUPS');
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
