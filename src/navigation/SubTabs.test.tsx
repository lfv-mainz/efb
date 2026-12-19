import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Navigation } from './Navigation';
import { SubTabs } from './SubTabs';

it('shows the pages of the flight as tabs, in the order of preparing it', () => {
  render(<SubTabs route={{ screen: 'tl' }} />);
  const tabs = within(screen.getByRole('navigation', { name: 'Flug' })).getAllByRole('link');
  expect(tabs.map((tab) => tab.textContent)).toEqual(['M&B', 'Start/Ldg', 'Reiseflug', 'Übersicht']);
  expect(tabs[1]).toHaveAttribute('aria-current', 'page');
});
it('puts weather and airfield together under briefing', () => {
  render(<SubTabs route={{ screen: 'airport' }} />);
  const tabs = within(screen.getByRole('navigation', { name: 'Briefing' })).getAllByRole('link');
  expect(tabs.map((tab) => tab.textContent)).toEqual(['Wetter', 'Flugplatz']);
});
it('has no tabs on a page of its own', () => {
  render(<SubTabs route={{ screen: 'contacts' }} />);
  expect(screen.queryByRole('navigation')).toBeNull();
});
it('leads back to the page of the flight opened last', () => {
  render(<SubTabs route={{ screen: 'perf' }} />).unmount();
  render(<Navigation route={{ screen: 'weather' }} />);
  expect(screen.getByRole('link', { name: 'Flug' })).toHaveAttribute('href', '#/leistung');
});
