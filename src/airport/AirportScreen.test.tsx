import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AirportScreen } from './AirportScreen';

it('offers webcam, phone numbers, online services and briefing pages', () => {
  render(<AirportScreen />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Mainz-Finthen \(EDFZ\)$/);
  expect(screen.getByRole('button', { name: 'Webcam neu laden' })).toBeVisible();
  expect(screen.getByRole('img', { name: 'Webcam Flugplatz Mainz-Finthen' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Flugleitung anrufen +49 6131 55450-45' })).toHaveAttribute(
    'href',
    'tel:+4961315545045',
  );
  expect(screen.getByRole('link', { name: 'Reservierungssystem' })).toHaveAttribute('href', 'https://fly-mainz.de/');
  expect(screen.getByRole('link', { name: 'PPR und FoF Portal' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'LFV Mainz Cloud' })).toHaveAttribute('href', 'https://lfv-mainz.cloud/');
  expect(screen.getByRole('link', { name: 'Lärmschutz' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'AIP und Karten (DFS)' })).toBeVisible();
  expect(screen.queryByRole('link', { name: /^AIP:/ })).toBeNull();
});
it('puts the online services in the same row as the call buttons', () => {
  render(<AirportScreen />);
  const row = screen.getByRole('link', { name: /Flugleitung anrufen/ }).parentElement;
  for (const name of [/Verein anrufen/, 'Reservierungssystem', 'PPR und FoF Portal', 'LFV Mainz Cloud']) {
    expect(screen.getByRole('link', { name }).parentElement).toBe(row);
  }
  expect(screen.queryByRole('heading', { name: 'Online-Dienste' })).toBeNull();
});
it('gives the briefing pages full-width buttons with their whole name', () => {
  render(<AirportScreen />);
  for (const name of ['VFR An- und Abflüge', 'Öffnungszeiten', 'AIP und Karten (DFS)']) {
    const link = screen.getByRole('link', { name });
    expect(link).toHaveClass('wide');
    expect(link).toHaveTextContent(name);
  }
});
it('orders the briefing as a pilot prepares, IFR last', () => {
  render(<AirportScreen />);
  const briefing = screen.getByRole('region', { name: 'Pilot Briefing' });
  expect([...briefing.querySelectorAll('a')].map((a) => a.textContent)).toEqual([
    'Öffnungszeiten',
    'VFR An- und Abflüge',
    'Lärmschutz',
    'AIP und Karten (DFS)',
    'IFR An- und Abflüge',
  ]);
});
it('has at most five tiles in a row, each with a word short enough for a fifth of a phone', () => {
  render(<AirportScreen />);
  const row = screen.getByRole('link', { name: /Flugleitung anrufen/ }).parentElement!;
  const words = [...row.children].map((tile) => tile.textContent);
  expect(words).toEqual(['Flugleitung', 'Verein', 'Buchen', 'PPR', 'Cloud']);
});
