import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { modelFor } from './model';
import { PerfScreen } from './PerfScreen';

const gph = 3.785411784;
const at = (profile: string, paFt: number, tempC: number) => modelFor(profile)!.settings(paFt, tempC);
const setting = (profile: string, paFt: number, tempC: number, name: string) =>
  at(profile, paFt, tempC).find((s) => s.name === name)!;

it('SR20 G1: reads a tabulated point, 8000 ft ISA 65 %', () => {
  // Page 5-22: 2500 rpm, 21.2 inHg, 65 %, 146 KTAS, 10.5 US gal/h.
  const s = setting('sr20g1', 8000, -1, '65 %');
  expect(s).toMatchObject({ rpm: 2500, mpInHg: 21.2, ktas: 146, propRpm: null });
  expect(s.fuelLph).toBeCloseTo(10.5 * gph, 0);
  expect(s.planLph).toBe(s.fuelLph);
});
it('SR20 G6: reads between two altitudes and between two powers', () => {
  // Page 5-31, ISA: 2000 ft 65 % lies between 68 % and 64 %; 4000 ft between 67 % and 63 %.
  const s = setting('sr20g6', 3000, 9, '65 %');
  expect(s.ktas).toBeGreaterThanOrEqual(136);
  expect(s.ktas).toBeLessThanOrEqual(142);
  expect(s.fuelLph).toBeGreaterThan(10.5 * gph);
  expect(s.fuelLph).toBeLessThan(11.6 * gph);
});
it('SR20: gives nothing outside the table', () => {
  expect(at('sr20g1', 1500, 12)).toEqual([]);
  expect(at('sr20g1', 15000, -15)).toEqual([]);
  expect(at('sr20g1', 8000, 40)).toEqual([]);
  expect(at('sr20g1', 14000, -13).map((s) => s.name)).toEqual(['55 %']);
});
it('SR20 G1: climbs as in the table, 10 % more for each started 10 °C above ISA', () => {
  const model = modelFor('sr20g1')!;
  expect(model.climb(0, 6000, 0)!.timeMin).toBeCloseTo(8.4, 5);
  expect(model.climb(0, 6000, 0)!.fuelL).toBeCloseTo(2.0 * gph, 5);
  expect(model.climb(0, 6000, 12)!.fuelL).toBeCloseTo(2.0 * gph * 1.2, 5);
});
it('PA-28: climbs as its graph shows, matching the manual’s example, p. 5-18', () => {
  // Printed: 1500 to 5000 ft takes 8 min, 2 gal and 13 NM. Read from the graph at ISA, with 10 % on top.
  const climb = modelFor('pa28-161')!.climb(1500, 5000, 0)!;
  expect(climb.timeMin).toBeGreaterThanOrEqual(7);
  expect(climb.timeMin).toBeLessThanOrEqual(9);
  expect(climb.fuelL).toBeGreaterThanOrEqual(1.5 * gph);
  expect(climb.fuelL).toBeLessThanOrEqual(2.2 * gph);
  expect(modelFor('pa28-161')!.climb(0, 6000, 5)!.timeMin).toBeCloseTo(13.4 * 1.25, 5);
});
it('FK9: the three settings of the manual, at any altitude', () => {
  expect(at('fk9-wing', 2000, 11).map((s) => [s.name, s.rpm, s.fuelLph, s.ktas, s.mpInHg])).toEqual([
    ['55 %', 4300, 14.5, 86, null],
    ['65 %', 4800, 17.5, 100, null],
    ['75 %', 5000, 19, 103, null],
  ]);
});

const type = (name: RegExp, value: string) => userEvent.type(screen.getByRole('textbox', { name }), value);
const flight = async () => {
  await type(/Reiseflughöhe/, '6000');
  await type(/QNH/, '1013');
  await type(/Temp/, '3');
  await type(/Kraftstoff/, '57');
};

it('shows cruise and endurance for the FK9 and says what is left out', async () => {
  render(<PerfScreen registration="D-MMZG" />);
  await flight();
  expect(screen.getByRole('table', { name: 'Flugdauer und Reichweite' })).toBeVisible();
  expect(screen.queryByRole('table', { name: 'Steig- und Sinkflug' })).toBeNull();
  expect(screen.getByText(/Steigflug ist nicht eingerechnet/)).toBeVisible();
  // The manual names no taxi fuel; say so instead of deducting "0 l".
  expect(screen.getByText(/Anlassen und Rollen sind nicht abgezogen/)).toBeVisible();
});
it('shows the climb of the PA-28 and says how it was read', async () => {
  render(<PerfScreen registration="D-ETIK" />);
  await flight();
  const table = screen.getByRole('table', { name: 'Steig- und Sinkflug' });
  expect(within(table).getByRole('row', { name: /^Steigflug/ })).toBeVisible();
  expect(screen.getByText(/über ISA \+ 25 %/)).toHaveTextContent(/Diagramm/);
  expect(screen.queryByText(/Steigflug ist nicht eingerechnet/)).toBeNull();
});
it('shows climb but no descent for the SR20', async () => {
  render(<PerfScreen registration="D-EUMZ" />);
  await flight();
  const table = screen.getByRole('table', { name: 'Steig- und Sinkflug' });
  expect(within(table).getByRole('row', { name: /^Steigflug/ })).toBeVisible();
  expect(within(table).queryByRole('row', { name: /^Sinkflug/ })).toBeNull();
  expect(screen.getByText(/Sinkflug ist wie Reiseflug gerechnet/)).toBeVisible();
});
it('lists every aircraft with performance data', () => {
  render(<PerfScreen />);
  const chips = within(screen.getByRole('navigation', { name: 'Flugzeug' })).getAllByRole('link');
  expect(chips.map((c) => c.textContent)).toEqual(
    ['D-ELHW', 'D-EQBK', 'D-EQRS', 'D-ETIK', 'D-EUKS', 'D-EUMZ', 'D-EWER', 'D-EZHS', 'D-MMZG', 'D-MMZH', 'D-MMZI'],
  );
});
it('PA-28: reads rpm and speed from the three cruise tables, p. 5-19 to 5-21', () => {
  expect(at('pa28-161', 4000, 7).map((s) => [s.name, s.rpm, s.ktas, s.mpInHg])).toEqual([
    ['55 %', 2340, 98, null],
    ['65 %', 2480, 107, null],
    ['75 %', 2610, 112, null],
  ]);
  expect(setting('pa28-161', 0, 15, '65 %').fuelLph).toBeCloseTo(9.2 * gph, 0);
});
it('PA-28: drops 75 % where the manual gives no speed for it', () => {
  expect(at('pa28-161', 6000, 3).map((s) => s.name)).toEqual(['55 %', '65 %']);
});
it('WT9: offers fuel flows and reads MAP and speed for them, p. 5-13', () => {
  expect(at('wt9', 6000, 3).map((s) => [s.name, s.mpInHg, s.fuelLph, s.ktas])).toEqual([
    ['16 l/h', 20.9, 16, 105],
    ['18 l/h', 22.1, 18, 113],
    ['20 l/h', 22.5, 20, 116],
  ]);
  expect(at('wt9', 10000, -5).map((s) => s.name)).toEqual(['16 l/h', '18 l/h']);
});
it('D-MMZI: shows cruise without a weighing', async () => {
  render(<PerfScreen registration="D-MMZI" />);
  await flight();
  expect(screen.getByRole('table', { name: 'Flugdauer und Reichweite' })).toBeVisible();
  expect(screen.getByText(/Musterhandbuch/)).toBeVisible();
});
it('D-EZHS: shows the engine RPM alone, without the propeller’s', async () => {
  render(<PerfScreen registration="D-EZHS" />);
  await flight();
  const rows = within(screen.getByRole('table', { name: 'Reiseflug' })).getAllByRole('row').slice(1);
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) expect(row.children[1]!.textContent).toMatch(/^\d{4}$/);
});
