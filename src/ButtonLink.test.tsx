import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AirportScreen } from './airport/AirportScreen';
import { ContactsScreen } from './contacts/ContactsScreen';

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
  for (const link of screen.getAllByRole('link')) expect(link.textContent!.replace('\u00ad', '').length).toBeLessThanOrEqual(11);
});
