import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AircraftDetail } from './aircraft/AircraftDetail';
import { fleet } from './aircraft/fleet';
import { AirportScreen } from './airport/AirportScreen';
import { ContactsScreen } from './contacts/ContactsScreen';

it.each([
  ['airport', <AirportScreen />],
  ['contacts', <ContactsScreen />],
  ['aircraft', <AircraftDetail aircraft={{ ...fleet[0]!, documentsUrl: 'https://edfz.de/a' }} />],
])('shows every link on the %s screen as a button', (_name, screenElement) => {
  render(screenElement);
  const links = screen.getAllByRole('link');
  expect(links.filter((link) => !link.classList.contains('action'))).toEqual([]);
});
