import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AirportScreen } from './airport/AirportScreen';
import { ContactsScreen } from './contacts/ContactsScreen';
import { EmergencyScreen } from './emergency/EmergencyScreen';
import { saveReport } from './weather/cache';
import fixture from './weather/fixtures/brightsky.json';
import { parseBrightSky } from './weather/report';
import { MbScreen } from './mb/MbScreen';
import { SettingsScreen } from './settings/SettingsScreen';
import { TlScreen } from './tl/TlScreen';
import { WeatherScreen } from './weather/WeatherScreen';

afterEach(() => vi.unstubAllGlobals());
const never = () => new Promise<never>(() => {});

it.each([
  ['Wetter', <WeatherScreen load={never} metar={never} />],
  ['Flugplatz', <AirportScreen />],
  ['M&B', <MbScreen registration="D-EUKS" />],
  ['Start/Ldg', <TlScreen registration="D-EUKS" />],
  ['Kontakte', <ContactsScreen />],
  ['Notfall', <EmergencyScreen />],
  ['Einstellungen', <SettingsScreen />],
])('puts a short line of the same kind under the title of %s', (_page, screenElement) => {
  saveReport(parseBrightSky(fixture, new Date('2026-12-13T13:00:00Z')));
  render(screenElement);
  const line = screen.getByRole('heading', { level: 1 }).nextElementSibling;
  expect(line).toHaveClass('subtitle');
  expect(line!.textContent).not.toBe('');
});

it.each([
  ['M&B', <MbScreen registration="D-EUKS" />],
  ['Start/Ldg', <TlScreen registration="D-EUKS" />],
])('has the plane selection below the title on %s', (_page, screenElement) => {
  render(screenElement);
  const title = screen.getByRole('heading', { level: 1 });
  const chips = screen.getByRole('navigation', { name: 'Flugzeug' });
  expect(title.compareDocumentPosition(chips) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
