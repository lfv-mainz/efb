import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Navigation } from './Navigation';

it('gives every tab a decorative icon next to its label', () => {
  render(<Navigation route={{ screen: 'detail', registration: 'D-EUPS' }} />);
  const tabs = screen.getAllByRole('link');
  expect(tabs.map((tab) => tab.textContent)).toEqual(['Wetter', 'Flugplatz', 'Flugzeuge', 'Kontakte']);
  for (const tab of tabs) expect(tab.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  expect(screen.getByRole('link', { name: 'Flugzeuge' })).toHaveAttribute('aria-current', 'page');
});
