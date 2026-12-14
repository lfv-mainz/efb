import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { MbScreen } from './mb/MbScreen';
import { PerfScreen } from './perf/PerfScreen';
import { massesFromMb } from './tl/fromMb';
import { profileFor } from './aircraft/selection';

const box = (name: RegExp) => screen.getByRole('textbox', { name });
const type = (name: RegExp, value: string) => userEvent.type(box(name), value);
const status = () => screen.getByRole('status');
const flight = async () => {
  await type(/Reiseflughöhe/, '6000');
  await type(/QNH/, '1013');
  await type(/Temp/, '3');
  await type(/Platzhöhe/, '0');
};

it.each(['D-ELHW', 'D-EUMZ'])('%s: takes the fuel for mass and balance in US gallons', async (registration) => {
  render(<MbScreen registration={registration} />);
  await type(/Pilot \(kg\)/, '80');
  await type(/Kraftstoff \(US gal\)/, '30');
  expect(box(/Verbrauch \(US gal\)/)).toBeVisible();
  // Of 30 US gal the taxi fuel is gone at take-off; a gallon is 2.73 kg.
  const [empty, taxiGal] = registration === 'D-ELHW' ? [958.9, 1.5] : [971, 1];
  const takeoff = Math.ceil(empty + 80 + (30 - taxiGal) * 3.785411784 * 0.72);
  expect(screen.getByText('Start', { selector: 'dt' }).nextElementSibling).toHaveTextContent(`${takeoff} kg`);
});
it('D-EUMZ: allows the 56 US gal usable and no more', async () => {
  render(<MbScreen registration="D-EUMZ" />);
  await type(/Pilot \(kg\)/, '80');
  await type(/Kraftstoff \(US gal\)/, '56');
  expect(status()).not.toHaveTextContent('ausfliegbar');
  await type(/Kraftstoff \(US gal\)/, '{Backspace}7');
  expect(status()).toHaveTextContent('Kraftstoff über 56 US gal ausfliegbar');
});
it('leaves the other aircraft in litres', () => {
  render(<MbScreen registration="D-EUKS" />);
  expect(box(/Kraftstoff \(l\)/)).toBeVisible();
  expect(screen.queryByRole('textbox', { name: /US gal/ })).toBeNull();
});
it('does not read litres saved earlier as gallons', () => {
  const saved = { pilotKg: '80', passengerKg: '', baggageKg: '', fuelL: '40', tripL: '' };
  localStorage.setItem('efb.mb.loading.v1.D-EUMZ', JSON.stringify(saved));
  localStorage.setItem('efb.perf.tanks.v1.D-EUMZ', JSON.stringify({ fuelL: '40', fromMb: '' }));
  render(<MbScreen registration="D-EUMZ" />).unmount();
  render(<PerfScreen registration="D-EUMZ" />);
  expect(box(/Kraftstoff an Bord/)).toHaveValue('');
});
it('D-EUMZ: shows the performance page in US gallons, flows as in the handbook', async () => {
  render(<PerfScreen registration="D-EUMZ" />);
  await flight();
  await type(/Kraftstoff an Bord \(US gal\)/, '56');
  expect(screen.getByText(/Ausfliegbar höchstens 56 US gal\./)).toBeVisible();
  const cruise = screen.getByRole('table', { name: 'Reiseflug' });
  expect(within(cruise).getByRole('columnheader', { name: 'gal/h' })).toBeVisible();
  const flows = within(cruise)
    .getAllByRole('row')
    .slice(1)
    .map((row) => Number(row.children[3]!.textContent!.replace(',', '.')));
  expect(Math.max(...flows)).toBeLessThan(17);
  expect(screen.getByRole('columnheader', { name: 'Reserve gal' })).toBeVisible();
  expect(screen.getByRole('columnheader', { name: 'gal' })).toBeVisible();
  expect(screen.getByText(/Abgezogen: 1 US gal Anlassen und Rollen/)).toBeVisible();
});
it('D-EUMZ: takes over the gallons from mass and balance unchanged', async () => {
  const mb = render(<MbScreen registration="D-EUMZ" />);
  await type(/Kraftstoff \(US gal\)/, '40');
  mb.unmount();
  render(<PerfScreen registration="D-EUMZ" />);
  await userEvent.click(screen.getByRole('button', { name: /M&B/ }));
  expect(box(/Kraftstoff an Bord/)).toHaveValue('40');
});
it('keeps the litres in the Aquila’s endurance note', async () => {
  render(<PerfScreen registration="D-EUKS" />);
  await flight();
  await type(/Kraftstoff an Bord \(l\)/, '100');
  expect(screen.getByText(/Abgezogen: 2 l Anlassen und Rollen/)).toBeVisible();
});
it('D-EUMZ: hands the take-off page the mass with the fuel read as gallons', async () => {
  render(<MbScreen registration="D-EUMZ" />);
  await type(/Pilot \(kg\)/, '80');
  await type(/Kraftstoff \(US gal\)/, '30');
  const weighed = { emptyMassKg: 971, armM: 3.582, maxTakeoffKg: 1361 };
  // 971 + 80 kg + 29 US gal after taxiing (79.04 kg), shown rounded up.
  expect(massesFromMb('D-EUMZ', profileFor('D-EUMZ')!, weighed)).toEqual({ takeoffKg: '1131', landingKg: '1131' });
});
