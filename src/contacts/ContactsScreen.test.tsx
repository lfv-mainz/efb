import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ContactsScreen } from './ContactsScreen';

it('lists names by area without cloud buttons of its own', () => {
  render(<ContactsScreen />);
  expect(screen.getByRole('region', { name: 'Motorflug' })).toHaveTextContent('Walter Baaz');
  expect(screen.getByRole('region', { name: 'Ultraleicht' })).toHaveTextContent('Renate Langer');
  expect(screen.queryByRole('link', { name: /Telefon und E-Mail/ })).toBeNull();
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

it('marks the call buttons with a phone icon', () => {
  render(<ContactsScreen />);
  for (const link of screen.getAllByRole('link', { name: /anrufen/ })) {
    expect(link.querySelector('svg')).not.toBeNull();
  }
});

it('keeps roles that serve everyone under Allgemein', () => {
  render(<ContactsScreen />);
  const general = screen.getByRole('region', { name: 'Allgemein' });
  for (const role of ['Abrechnungswesen', 'Lizenzen und Medical', 'Headsets und E-Geräte', 'Hallenpate (Hallen 1-3)']) {
    expect(general).toHaveTextContent(role);
    expect(screen.getByRole('region', { name: 'Motorflug' })).not.toHaveTextContent(role);
  }
  expect(general.textContent).not.toMatch(/@|\d{6}/);
  expect(screen.queryByText(/Flugzeugwarte (Echo|UL)/)).toBeNull();
  expect(screen.getAllByText('Flugzeugwarte')).toHaveLength(2);
});
it('lists every Beisitzer with the board only', () => {
  render(<ContactsScreen />);
  const board = screen.getByRole('region', { name: 'Vorstand' });
  for (const role of [
    'Beisitzer Motorflug',
    'Beisitzer Ultraleichtflug',
    'Beisitzer Segelflug',
    'Beisitzer Flugbetrieb',
  ]) {
    expect(board).toHaveTextContent(role);
  }
  for (const name of ['Motorflug', 'Ultraleicht']) {
    const region = screen.getByRole('region', { name });
    expect(region).not.toHaveTextContent('Beisitzer');
    expect(region).toHaveTextContent('Referent');
  }
});
it('lists the board, each member once', () => {
  render(<ContactsScreen />);
  const board = screen.getByRole('region', { name: 'Vorstand' });
  for (const text of [
    '1. Vorsitzende',
    'Natalie Schleutermann',
    'Julia Geck',
    'Sebastian Gläsner',
    'Rüdiger Weber',
    'Schatzmeister',
    'Helmut Brunner',
    'Kai Behrendt',
    'Ehrenvorsitzender',
    'Hermann Kuhn',
  ]) {
    expect(board).toHaveTextContent(text);
  }
  expect(screen.getByRole('region', { name: 'Ultraleicht' })).not.toHaveTextContent('Vorsitzende');
  expect(screen.getAllByText(/Ralf Schwöll/)).toHaveLength(1);
  expect(screen.getAllByText(/Frank Mehler/)).toHaveLength(1);
});

it('calls the Garmin role Avionik-Update in both areas', () => {
  render(<ContactsScreen />);
  expect(screen.getByRole('region', { name: 'Ultraleicht' })).toHaveTextContent('Avionik-UpdatePeter Doelker');
  expect(screen.queryByText('Garmin')).toBeNull();
});

it('puts Dokumente in the same row as the call buttons', () => {
  render(<ContactsScreen />);
  const row = screen.getByRole('link', { name: /Flugleitung anrufen/ }).parentElement;
  expect(screen.getByRole('link', { name: 'Dokumente auf edfz.de' }).parentElement).toBe(row);
});
