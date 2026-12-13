import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { rememberAircraft } from '../aircraft/selection';
import { EmergencyScreen } from './EmergencyScreen';

type Success = (position: { coords: { latitude: number; longitude: number; accuracy: number } }) => void;
const stubLocation = (watch: (ok: Success, failed: () => void) => void) =>
  vi.stubGlobal('navigator', {
    language: 'de-DE',
    geolocation: { watchPosition: (ok: Success, failed: () => void) => (watch(ok, failed), 1), clearWatch: () => {} },
  });
const atFinthen = () => stubLocation((ok) => ok({ coords: { latitude: 49.96853, longitude: 8.14797, accuracy: 8 } }));
// No test talks to OpenStreetMap; by default the lookup never answers.
beforeEach(() => vi.stubGlobal('fetch', () => new Promise<Response>(() => {})));
afterEach(() => vi.unstubAllGlobals());

const inFlight = () => screen.getByRole('region', { name: 'Im Flug' });
const onGround = () => screen.getByRole('region', { name: 'Am Boden' });

it('switches between in flight and on the ground, starting in flight', async () => {
  render(<EmergencyScreen />);
  const button = (name: string) => screen.getByRole('button', { name });
  expect(button('Im Flug')).toHaveAttribute('aria-pressed', 'true');
  expect(onGround()).not.toHaveAttribute('data-active');
  await userEvent.click(button('Am Boden'));
  expect(button('Am Boden')).toHaveAttribute('aria-pressed', 'true');
  expect(onGround()).toHaveAttribute('data-active', 'true');
  expect(inFlight()).not.toHaveAttribute('data-active');
});

it('writes out the call with the chosen callsign and the position', () => {
  rememberAircraft('D-EUKS');
  atFinthen();
  render(<EmergencyScreen />);
  for (const text of ['121,5 MHz', '7700', '7600', 'MAYDAY MAYDAY MAYDAY', 'D-EUKS, Aquila A211 GX', 'bei Flugplatz Mainz-Finthen (EDFZ)', 'Personen an Bord', 'PAN PAN']) {
    expect(inFlight()).toHaveTextContent(text);
  }
});

it('has 112 first and then the others in notification order', () => {
  render(<EmergencyScreen />);
  expect(within(onGround()).getAllByRole('link').map((c) => c.getAttribute('href'))).toEqual([
    'tel:112', 'tel:+4953135480', 'tel:+4961037075500', 'tel:+49251135757', 'tel:+4961315545024',
  ]);
});

it('shows the own position on the ground in aviation and in decimal form', () => {
  let report: Success = () => {};
  stubLocation((ok) => (report = ok));
  render(<EmergencyScreen />);
  expect(onGround()).toHaveTextContent('Position wird gesucht');
  act(() => report({ coords: { latitude: 49.96853, longitude: 8.14797, accuracy: 7.6 } }));
  for (const text of ["N 49° 58,11'", "E 008° 08,88'", '49.96853, 8.14797', '±8 m', 'OpenStreetMap-Mitwirkende']) {
    expect(onGround()).toHaveTextContent(text);
  }
});

it('says when there is no position and offers to try again', () => {
  stubLocation((_ok, failed) => failed());
  render(<EmergencyScreen />);
  expect(onGround()).toHaveTextContent('Standort nicht verfügbar');
  expect(within(onGround()).getByRole('button', { name: 'Erneut orten' })).toBeInTheDocument();
});

it('adds the street address when online, and says that the position was sent for it', async () => {
  vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ address: { road: 'Am Flugplatz', city: 'Mainz' } }) }));
  atFinthen();
  render(<EmergencyScreen />);
  expect(await screen.findByText('Am Flugplatz, Mainz')).toBeInTheDocument();
  expect(screen.getByText(/an OpenStreetMap gesendet/)).toBeInTheDocument();
});

it('never guesses a callsign, and has no plane selection of its own', () => {
  render(<EmergencyScreen />);
  expect(inFlight()).toHaveTextContent('… Rufzeichen und Muster');
  expect(screen.queryByRole('navigation', { name: 'Flugzeug' })).toBeNull();
});

it('keeps the callsign out of the heading', () => {
  rememberAircraft('D-EUKS');
  render(<EmergencyScreen />);
  const line = screen.getByRole('heading', { level: 1 }).nextElementSibling!;
  expect(line).toHaveTextContent('Anrufen, funken, Standort melden');
  expect(line).not.toHaveTextContent('D-EUKS');
});
