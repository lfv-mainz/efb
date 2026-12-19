import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { AircraftStrip } from './AircraftStrip';
import { pickedAircraft, rememberAircraft } from './selection';

const toggle = () => screen.getByRole('button', { name: /^Flugzeug: / });
const list = () => screen.getByRole('dialog', { name: 'Flugzeug wählen' });

it('names the aircraft of the whole app on every page', () => {
  rememberAircraft('D-EUPS');
  render(<AircraftStrip route={{ screen: 'weather' }} />);
  expect(toggle()).toHaveAccessibleName('Flugzeug: D-EUPS, Robin DR 401 – wechseln');
});
it('lists the whole fleet by category and marks the aircraft without data for the page', async () => {
  render(<AircraftStrip route={{ screen: 'tl' }} />);
  await userEvent.click(toggle());
  const motor = within(list()).getByRole('heading', { name: 'Motorflugzeug' }).parentElement!;
  const ul = within(list()).getByRole('heading', { name: 'Ultraleichtflugzeug' }).parentElement!;
  expect(within(motor).getAllByRole('button')).toHaveLength(9);
  expect(
    within(ul)
      .getAllByRole('button')
      .map((b) => b.textContent),
  ).toEqual(['D-MMZGFK9 Mk VI', 'D-MMZHFK9 Mk VI', 'D-MMZIDynamic WT-9keine Daten für diese Seite']);
});
it('leaves out what is hidden in the settings', async () => {
  localStorage.setItem('efb.hidden.v1', JSON.stringify(['D-EUKS']));
  render(<AircraftStrip route={{ screen: 'mb' }} />);
  await userEvent.click(toggle());
  expect(within(list()).queryByRole('button', { name: /D-EUKS/ })).toBeNull();
});
it('changes the aircraft for every page, and the one in the address with it', async () => {
  location.hash = '#/mb/D-EUKS';
  render(<AircraftStrip route={{ screen: 'mb', registration: 'D-EUKS' }} />);
  await userEvent.click(toggle());
  await userEvent.click(within(list()).getByRole('button', { name: /D-ETIK/ }));
  expect(pickedAircraft()).toBe('D-ETIK');
  expect(location.hash).toBe('#/mb/D-ETIK');
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('closes the list with Escape', async () => {
  render(<AircraftStrip route={{ screen: 'mb' }} />);
  await userEvent.click(toggle());
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(toggle()).toHaveAttribute('aria-expanded', 'false');
});
