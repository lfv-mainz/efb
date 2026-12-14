import { render, screen, within } from '@testing-library/react';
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

const fob = () => screen.getByRole('region', { name: 'Fliegen ohne Betriebsleitung' });
/** The text of one part, found by the title one taps to open it. */
const part = (title: RegExp) => within(fob()).getByText(title).closest('details')!.textContent;

it('tells the rules for flying without a tower, during and outside opening hours', () => {
  render(<AirportScreen />);
  expect(part(/^Während der Öffnungszeiten/)).toMatch(/5 Minuten vor dem Einflug in die Platzrunde/);
  expect(part(/^Außerhalb der Öffnungszeiten/)).toMatch(/Nur für eingewiesene.*Vereinsmitglieder/);
  expect(part(/^Außerhalb der Öffnungszeiten/)).toMatch(/spätestens eine Stunde vor/);
  expect(within(fob()).getByRole('link', { name: /edfz\.de/ })).toHaveAttribute(
    'href',
    'https://edfz.de/flugplatz/pilot-briefing/fob/',
  );
});
it('has the radio calls and how to switch on the runway lights', () => {
  render(<AirportScreen />);
  expect(part(/^Funksprüche/)).toMatch(/Endanflug Piste 07\/25/);
  expect(part(/^Funksprüche/)).toMatch(/Rollhalt Piste 07\/25, abflugbereit/);
  expect(part(/^Landebahnbefeuerung/)).toMatch(/7-mal innerhalb von 8 Sekunden/);
});
it('says nothing about keys or the alarm system, which are not for the public', () => {
  render(<AirportScreen />);
  expect(fob().textContent).not.toMatch(/Alarm|Schlüssel|Tresor|Kaution/i);
});
it('has the same parts in English', () => {
  Object.defineProperty(navigator, 'language', { get: () => 'en-GB', configurable: true });
  render(<AirportScreen />);
  const region = screen.getByRole('region', { name: 'Flying without a tower' });
  expect(region.querySelectorAll('details')).toHaveLength(4);
  expect(region.textContent).toMatch(/7 times within 8 seconds/);
  Object.defineProperty(navigator, 'language', { get: () => 'de-DE', configurable: true });
});

it('draws something in every button on the page', () => {
  const { container } = render(<AirportScreen />);
  const icons = [...container.querySelectorAll('a.action')];
  expect(icons.length).toBeGreaterThan(8);
  for (const link of icons) expect(link.querySelector('path')?.getAttribute('d'), link.textContent!).toBeTruthy();
});
