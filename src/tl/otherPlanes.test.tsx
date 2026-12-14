import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { TlScreen } from './TlScreen';

const type = (name: RegExp, value: string) => userEvent.type(screen.getByRole('textbox', { name }), value);
const fill = async (mass = '1000') => {
  await type(/Startmasse/, mass);
  await type(/Landemasse/, mass);
  await type(/Temp/, '15');
  await type(/QNH/, '1013');
};
const row = (start: string) => screen.getAllByRole('row', { name: new RegExp(`^${start}`) })[0]!;

it('lists the aircraft with distances', () => {
  render(<TlScreen registration="D-EUMZ" />);
  const chips = within(screen.getByRole('navigation', { name: 'Flugzeug' })).getAllByRole('link');
  expect(chips.map((c) => c.textContent)).toEqual([
    'D-ELHW',
    'D-EQBK',
    'D-EQRS',
    'D-ETIK',
    'D-EUKS',
    'D-EUMZ',
    'D-EUPS',
    'D-EWER',
    'D-EZHS',
    'D-MMZG',
    'D-MMZH',
  ]);
});
it('DR400: shows take-off and landing distances and names the supplement', async () => {
  render(<TlScreen registration="D-EUPS" />);
  await fill();
  expect(row('Start')).toHaveTextContent(/\d+ m/);
  expect(row('Landung')).toHaveTextContent(/\d+ m/);
  expect(screen.getByText(/E-614.*Seiten 5-4, 5-9, 5-10/)).toBeInTheDocument();
});
it('SR20: names the manual and leaves out the Aquila speeds', async () => {
  render(<TlScreen registration="D-EUMZ" />);
  await fill();
  expect(row('Start')).toHaveTextContent(/\d+ m/);
  expect(screen.getByText(/11934-003/)).toBeInTheDocument();
  expect(screen.queryByText(/Abheben 50/)).toBeNull();
});
it('SR20 G6: says what the air conditioner adds to the take-off', () => {
  render(<TlScreen registration="D-ELHW" />);
  expect(screen.getByText(/Klimaanlage/)).toHaveTextContent('+92 m');
});
it('D-MMZI: has no take-off and landing figures for now', () => {
  render(<TlScreen registration="D-MMZI" />);
  expect(screen.getByText('Start- und Landestrecken noch nicht verfügbar')).toBeVisible();
});
