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
  for (const text of [
    '121,5 MHz',
    '7700',
    '7600',
    'MAYDAY MAYDAY MAYDAY',
    'D-EUKS, Aquila A211 GX',
    'bei Flugplatz Mainz-Finthen (EDFZ)',
    'Personen an Bord',
    'PAN PAN',
  ]) {
    expect(inFlight()).toHaveTextContent(text);
  }
});

it('has 112 first and then the others in notification order', () => {
  render(<EmergencyScreen />);
  expect(
    within(onGround())
      .getAllByRole('link')
      .map((c) => c.getAttribute('href')),
  ).toEqual(['tel:112', 'tel:+4953135480', 'tel:+4961037075500', 'tel:+49251135757', 'tel:+4961315545024']);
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
  vi.stubGlobal('fetch', async () => ({
    ok: true,
    json: async () => ({ address: { road: 'Am Flugplatz', city: 'Mainz' } }),
  }));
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

it('says when the position is old, and keeps it out of the call', async () => {
  vi.useFakeTimers();
  atFinthen();
  render(<EmergencyScreen />);
  expect(screen.queryByText(/Standort ist/)).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(130_000));
  expect(onGround()).toHaveTextContent('Standort ist 2 min alt');
  expect(onGround()).toHaveTextContent("N 49° 58,11'"); // still shown, but marked
  expect(inFlight()).toHaveTextContent('… Position');
  vi.useRealTimers();
});

it('asks for a fresh fix, so that standing still does not look like a lost signal', async () => {
  vi.useFakeTimers();
  const coords = { latitude: 49.96853, longitude: 8.14797, accuracy: 8 };
  vi.stubGlobal('navigator', {
    language: 'de-DE',
    geolocation: {
      watchPosition: (ok: Success) => (ok({ coords }), 1),
      getCurrentPosition: (ok: Success) => ok({ coords }),
      clearWatch: () => {},
    },
  });
  render(<EmergencyScreen />);
  await act(() => vi.advanceTimersByTimeAsync(300_000));
  expect(screen.queryByText(/Standort ist/)).toBeNull();
  vi.useRealTimers();
});

it('credits OpenStreetMap in one line', async () => {
  vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ address: { road: 'Am Flugplatz' } }) }));
  atFinthen();
  render(<EmergencyScreen />);
  await screen.findByText('Am Flugplatz');
  expect(screen.getAllByText(/OpenStreetMap/)).toHaveLength(1);
});

it('looks up the street by itself, unless that is switched off in the settings', async () => {
  const fetcher = vi.fn(async () => ({ ok: true, json: async () => ({ address: { road: 'Am Flugplatz' } }) }));
  vi.stubGlobal('fetch', fetcher);
  atFinthen();
  const first = render(<EmergencyScreen />);
  await screen.findByText('Am Flugplatz');
  expect(screen.queryByRole('button', { name: /nachschlagen/ })).toBeNull();
  first.unmount();
  fetcher.mockClear();
  localStorage.setItem('efb.address.v1', 'false');
  render(<EmergencyScreen />);
  expect(fetcher).not.toHaveBeenCalled();
});

it('prints every number on its button, for dialling from another phone', () => {
  render(<EmergencyScreen />);
  for (const number of ['+49 531 35480', '+49 6103 707 5500', '+49 251 135757', '+49 6131 55450-24']) {
    expect(onGround()).toHaveTextContent(number);
  }
  for (const link of within(onGround()).getAllByRole('link')) expect(link).toHaveClass('wide');
});

it('says who reports an accident, and to use the frequency in use first', () => {
  render(<EmergencyScreen />);
  for (const text of ['sofort', 'BFU', 'Ultraleicht', '§ 31c']) expect(onGround()).toHaveTextContent(text);
  expect(onGround()).toHaveTextContent('nach MAYDAY');
  expect(inFlight()).toHaveTextContent('Zuerst auf der benutzten Frequenz');
});

it('credits OpenStreetMap below the call buttons', () => {
  atFinthen();
  render(<EmergencyScreen />);
  const credit = within(onGround()).getByText(/OpenStreetMap-Mitwirkende/);
  const last = within(onGround()).getAllByRole('link').at(-1)!;
  expect(last.compareDocumentPosition(credit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it('lists 112 first among the other numbers, below the position', () => {
  atFinthen();
  render(<EmergencyScreen />);
  const [first, second] = within(onGround()).getAllByRole('link');
  expect(first).toHaveAttribute('href', 'tel:112');
  expect(first!.parentElement).toBe(second!.parentElement);
  const position = within(onGround()).getByText(/Flugplatz Mainz-Finthen/);
  expect(position.compareDocumentPosition(first!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

it('writes 112 on its button like the other numbers', () => {
  render(<EmergencyScreen />);
  const first = within(onGround()).getAllByRole('link')[0]!;
  expect(first.querySelector('.dial')).toHaveTextContent('112');
  expect(first).toHaveTextContent('Notruf112');
});
