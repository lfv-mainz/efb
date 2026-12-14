import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Navigation } from './Navigation';

it('gives every tab a decorative icon next to its label', () => {
  render(<Navigation route={{ screen: 'mb', registration: 'D-EUPS' }} />);
  const tabs = screen.getAllByRole('link');
  expect(tabs.map((tab) => tab.textContent)).toEqual([
    'Wetter',
    'Flugplatz',
    'M&B',
    'Start/Ldg',
    'Leistung',
    'Speeds',
    'Flugzeuge',
    'Kontakte',
    'Einstellungen',
    'Info',
  ]);
  for (const tab of tabs) expect(tab.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  expect(screen.getByRole('link', { name: 'M&B' })).toHaveAttribute('aria-current', 'page');
});

it('opens the rest of the pages as a list from the more button, and closes it again', async () => {
  const { container } = render(<Navigation route={{ screen: 'weather' }} />);
  const more = screen.getByRole('button', { name: 'Mehr' });
  const rest = () => container.querySelector('.rest')!;
  expect(more).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(more);
  expect(more).toHaveAttribute('aria-expanded', 'true');
  expect(rest()).toHaveAttribute('data-open', 'true');
  await userEvent.keyboard('{Escape}');
  expect(more).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(more);
  await userEvent.click(screen.getByRole('link', { name: 'Kontakte' }));
  expect(more).toHaveAttribute('aria-expanded', 'false');
});

it('marks the more button when the open page is inside it', () => {
  render(<Navigation route={{ screen: 'settings' }} />);
  expect(screen.getByRole('button', { name: 'Mehr' })).toHaveAttribute('aria-current', 'true');
});
