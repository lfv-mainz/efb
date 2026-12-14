import { render, screen } from '@testing-library/react';
import { expect, it, afterEach, vi, describe } from 'vitest';
import { Footer } from './Footer';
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

describe('Footer', () => {
  it('leads to the Info page, under a name that also says Impressum', () => {
    render(<Footer />);
    expect(screen.getByRole('link', { name: 'Info & Impressum' })).toHaveAttribute('href', '#/info');
  });
});

describe('ButtonLink', () => {
  it.each([
    ['airport', <AirportScreen />],
    ['contacts', <ContactsScreen />],
  ])('shows every link on the %s screen as a button', (_name, screenElement) => {
    render(screenElement);
    const links = screen.getAllByRole('link');
    expect(links.filter((link) => !link.classList.contains('action'))).toEqual([]);
  });

  it.each([
    ['airport', <AirportScreen />],
    ['contacts', <ContactsScreen />],
  ])('draws every link on the %s screen as a small tile with an icon', (_name, screenElement) => {
    render(screenElement);
    for (const link of screen.getAllByRole('link').filter((l) => !l.classList.contains('wide'))) {
      expect(link).toHaveClass('tile');
      expect(link.querySelector('svg')).not.toBeNull();
      // one short word under the icon; the full name is what gets read out
      expect(link.textContent!.length).toBeLessThanOrEqual(12);
      expect(link).toHaveAccessibleName();
    }
  });

  it('uses words that fit a fifth of a phone screen on every tile', () => {
    render(<ContactsScreen />);
    for (const link of screen.getAllByRole('link')) expect(link.textContent!.length).toBeLessThanOrEqual(11);
  });
});

describe('PageTitle', () => {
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
});
