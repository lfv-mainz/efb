import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ContactsScreen } from './ContactsScreen';

it('lists names by area and links to the details in the cloud', () => {
  render(<ContactsScreen />);
  expect(screen.getByRole('region', { name: 'Motorflug' })).toHaveTextContent('Ralf Schwöll');
  expect(screen.getByRole('region', { name: 'Ultraleicht' })).toHaveTextContent('Renate Langer');
  expect(screen.getAllByRole('link', { name: /Telefon und E-Mail/ })).toHaveLength(2);
  // Member numbers stay out; only the public airfield and club numbers may appear.
  for (const name of ['Motorflug', 'Ultraleicht']) {
    expect(screen.getByRole('region', { name }).textContent).not.toMatch(/@|\d{6}/);
  }
});

it('offers to call the Flugleitung and the club', () => {
  render(<ContactsScreen />);
  expect(screen.getByRole('link', { name: 'Flugleitung anrufen +49 6131 55450-45' })).toHaveAttribute(
    'href',
    'tel:+4961315545045',
  );
  expect(screen.getByRole('link', { name: 'Verein anrufen +49 6131 55450-24' })).toBeVisible();
});

it('links the download page of the website', () => {
  render(<ContactsScreen />);
  expect(screen.getByRole('link', { name: 'Dokumente auf edfz.de' })).toHaveAttribute(
    'href',
    'https://edfz.de/verein/downloads-links/',
  );
});
