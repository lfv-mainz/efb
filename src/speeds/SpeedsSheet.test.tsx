import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AircraftScreen as SpeedsScreen } from '../aircraft/AircraftScreen';

const value = (table: string, row: string) =>
  within(within(screen.getByRole('table', { name: table })).getByRole('row', { name: new RegExp(`^${row}`) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);

it('shows the pattern and the reference speeds', () => {
  render(<SpeedsScreen registration="D-EUPS" />);
  expect(value('Platzrunde', 'Rotieren')).toEqual(['54', '']);
  expect(value('Platzrunde', 'Endanflug')).toEqual(['68', '']);
  expect(value('Platzrunde', 'Gegenanflug')).toEqual(['<92', '1. Stufe']);
  expect(value('Richtwerte', 'Vy')).toEqual(['92']);
});
it('shows the white arc of the A210 and says what 39 kt is', () => {
  render(<SpeedsScreen registration="D-EWER" />);
  expect(value('Richtwerte', 'Vs0')).toEqual(['44']);
  expect(screen.getByText(/39 kt ist die Überziehgeschwindigkeit/)).toBeVisible();
});
it('keeps 39 kt for the A211', () => {
  render(<SpeedsScreen registration="D-EUKS" />);
  expect(value('Richtwerte', 'Vs0')).toEqual(['39']);
  expect(screen.queryByText(/weißen Bogens/)).toBeNull();
});
it('is in English on an English device', () => {
  Object.defineProperty(navigator, 'language', { get: () => 'en-GB', configurable: true });
  render(<SpeedsScreen registration="D-EUPS" />);
  expect(value('Traffic pattern', 'Downwind')).toEqual(['<92', '1st notch']);
  Object.defineProperty(navigator, 'language', { get: () => 'de-DE', configurable: true });
});
it.each(['D-EZHS', 'D-EQRS'])('gives %s the Aquila speeds', (registration) => {
  render(<SpeedsScreen registration={registration} />);
  expect(value('Platzrunde', 'Endanflug')).toEqual(['60', 'Landung']);
  expect(value('Richtwerte', 'Vs0')).toEqual(['39']);
});

const power = (phase: string) =>
  within(screen.getByRole('table', { name: 'Platzrunde' })).getByRole('row', { name: new RegExp(`^${phase}`) })
    .firstChild!.textContent;

it.each([
  ['D-EWER', 'Rotieren', 'Max (2200–2260 RPM)'],
  ['D-EQBK', 'Rotieren', 'Max (2300–2385 RPM)'],
  ['D-EZHS', 'Rotieren', 'Max (5350–5500 RPM)'],
  ['D-EWER', 'Platzrundenhöhe', '24 inHg · 2050 RPM'],
  ['D-EQRS', 'Platzrundenhöhe', '≈ 25 inHg · 4800 RPM'],
  ['D-EUPS', 'Gegenanflug', '≈ 15 inHg'],
  ['D-EUMZ', 'Gegenanflug', '20 inHg'],
  ['D-ELHW', 'Queranflug', '≈ 20 %'],
  ['D-ETIK', 'Gegenanflug', '2000 RPM'],
])('%s: power at %s', (registration, phase, expected) => {
  render(<SpeedsScreen registration={registration} />);
  expect(power(phase)).toContain(expected);
});
it.each(['D-EQRS', 'D-EZHS'])('%s: shows the one pattern setting from practice, with no note', (registration) => {
  render(<SpeedsScreen registration={registration} />);
  expect(power('Platzrundenhöhe')).toContain('≈ 25 inHg · 4800 RPM');
  expect(screen.getAllByText(/\d inHg/)).toHaveLength(1);
  expect(screen.queryByText(/Motordrehzahl|aus der Praxis|Propeller/)).toBeNull();
});
it('gives the D-EWER no reduction to 2260 after take-off', () => {
  render(<SpeedsScreen registration="D-EWER" />);
  expect(power('Über Grund')).not.toContain('2260');
});

const speeds = (table: string, start: string) =>
  within(screen.getByRole('table', { name: table }))
    .getAllByRole('row', { name: new RegExp(`^${start}`) })
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    );

it('shows the FK9 speeds in km/h, by flap setting, from the manual', () => {
  render(<SpeedsScreen registration="D-MMZG" />);
  expect(
    within(screen.getByRole('table', { name: 'Empfohlene Geschwindigkeiten' })).getByRole('columnheader', {
      name: 'km/h',
    }),
  ).toBeVisible();
  expect(speeds('Empfohlene Geschwindigkeiten', 'Anflug')).toEqual([
    ['125', 'Stufe 0'],
    ['115', 'Stufe 1'],
    ['105', 'Stufe 2'],
  ]);
  expect(speeds('Richtwerte', 'Vne')).toEqual([['230']]);
  expect(screen.getByText(/über 7500 ft nur 205 km\/h/)).toBeVisible();
  expect(screen.getByText(/\(600 kg\)/)).toBeInTheDocument();
  expect(screen.queryByText(/Standardplatzrunde/)).toBeNull();
});
it('D-MMZI: has no speeds for now', () => {
  render(<SpeedsScreen registration="D-MMZI" />);
  expect(screen.getByText('Noch keine Speeds für dieses Flugzeug')).toBeVisible();
  expect(screen.queryByRole('table')).toBeNull();
});

it('D-ETIK: names the RPM as the least to reach at full power, not as a second setting', () => {
  render(<SpeedsScreen registration="D-ETIK" />);
  expect(screen.getByText('Max (min. 2330 RPM)')).toBeVisible();
});

const stall = () => screen.getByRole('table', { name: 'Überziehgeschwindigkeiten' });
const stallRows = () =>
  within(stall())
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      [within(row).getByRole('rowheader'), ...within(row).getAllByRole('cell')].map((cell) => cell.textContent),
    );

// Typed from the manuals' pages; a * marks what is calculated because the manual gives no figure.
it.each([
  [
    'D-EUKS',
    [
      ['Reise', '49', '51', '55', '>64'],
      ['Start', '45', '47', '51', '>60'],
      ['Landung', '39', '42', '47', '>57'],
    ],
  ],
  [
    'D-EWER',
    [
      ['Reise', '49', '53*', '58*', '69*'],
      ['Start', '45', '48*', '54*', '64*'],
      ['Landung', '39', '42*', '46*', '55*'],
    ],
  ],
  [
    'D-EUPS',
    [
      ['Eingefahren', '57', '61', '68*', '80'],
      ['1. Stufe', '53', '57', '63*', '76'],
      ['2. Stufe', '51', '55', '61*', '72'],
    ],
  ],
  [
    'D-ETIK',
    [
      ['0°', '50', '54', '59', '71'],
      ['40°', '44', '47', '52', '62'],
    ],
  ],
  [
    'D-ELHW',
    [
      ['0 %', '71', '76', '83', '98'],
      ['50 %', '67', '71', '77', '90'],
      ['100 %', '62', '65', '71', '85'],
    ],
  ],
  [
    'D-EUMZ',
    [
      ['0 %', '65', '70', '78', '92'],
      ['50 %', '61', '65', '72', '86'],
      ['100 %', '56', '61', '67', '80'],
    ],
  ],
  [
    'D-MMZG',
    [
      ['Stufe 0', '89', '96*', '106*', '126*'],
      ['Stufe 1', '85', '91*', '101*', '120*'],
      ['Stufe 2', '74', '80*', '88*', '105*'],
    ],
  ],
])('%s: shows the stall speeds by flap setting and bank', (registration, expected) => {
  render(<SpeedsScreen registration={registration} />);
  expect(stallRows()).toEqual(expected);
});
it('gives the load factor under each bank angle', () => {
  render(<SpeedsScreen registration="D-EUPS" />);
  const heads = within(stall())
    .getAllByRole('columnheader')
    .slice(1)
    .map((head) => head.textContent);
  expect(heads).toEqual(['0°n 1,00', '30°n 1,15', '45°n 1,41', '60°n 2,00']);
});
it('says what the stall figures hold for, and what the * means', () => {
  render(<SpeedsScreen registration="D-EWER" />);
  expect(screen.getByText(/kt IAS, 750 kg, Leerlauf\./)).toBeVisible();
  expect(screen.getByText(/\* berechnet/)).toBeVisible();
});
it('has no * note where the manual gives every figure', () => {
  render(<SpeedsScreen registration="D-ELHW" />);
  expect(screen.queryByText(/\* berechnet/)).toBeNull();
  expect(screen.getByText(/1428,8 kg, Leerlauf, vorderste Schwerpunktlage\./)).toBeVisible();
});
it('names the stall table where it can be seen', () => {
  render(<SpeedsScreen registration="D-EUPS" />);
  expect(within(stall()).getAllByRole('columnheader')[0]).toHaveTextContent('Überziehen');
});

it.each([
  ['D-ELHW', 'Vpd', '135'],
  ['D-ELHW', 'Vref', '80'],
  ['D-EUMZ', 'Va', '131–111'],
  ['D-ETIK', 'Vno', '126'],
  ['D-EQBK', 'Vne', '165'],
])('%s: %s from the club factsheet', (registration, name, expected) => {
  render(<SpeedsScreen registration={registration} />);
  expect(value('Richtwerte', name)).toEqual([expected]);
});
it('gives the take-off flaps their own Vfe', () => {
  render(<SpeedsScreen registration="D-EUMZ" />);
  const rows = within(screen.getByRole('table', { name: 'Richtwerte' })).getAllByRole('row', { name: /^Vfe/ });
  expect(rows.map((row) => row.textContent)).toEqual([
    'Vfehöchstens mit Startklappen120',
    'Vfehöchstens mit Klappen100',
  ]);
});
