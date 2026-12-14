import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { App } from '../App';
import { InfoScreen } from './InfoScreen';

it.each([
  ['Impressum', 'https://edfz.de/impressum/'],
  ['Datenschutz', 'https://edfz.de/datenschutz/'],
  ['Quellcode auf GitHub', 'https://github.com/lfv-mainz/efb'],
])('links %s', (name, href) => {
  render(<InfoScreen />);
  const link = screen.getByRole('link', { name });
  expect(link).toHaveAttribute('href', href);
  expect(link).toHaveClass('action', 'wide');
});
it('opens before the first-visit note has been accepted', async () => {
  window.location.hash = '';
  render(<App />);
  await userEvent.click(screen.getByRole('link', { name: 'Info & Impressum' }));
  expect(await screen.findByRole('link', { name: 'Impressum' })).toBeVisible();
  await userEvent.click(screen.getByRole('link', { name: 'Zurück' }));
  expect(await screen.findByRole('button', { name: 'Verstanden' })).toBeVisible();
  window.location.hash = '';
});
