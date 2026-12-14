import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { SettingsScreen } from '../settings/SettingsScreen';
import { applyTheme } from './theme';

const phonePrefersDark = (dark: boolean) =>
  vi.stubGlobal('matchMedia', () => ({ matches: dark, addEventListener: () => {} }));

afterEach(() => vi.unstubAllGlobals());

const theme = () => document.documentElement.dataset.theme;

it('follows the phone unless the pilot picks a theme', () => {
  phonePrefersDark(true);
  applyTheme();
  expect(theme()).toBe('dark');
  phonePrefersDark(false);
  applyTheme();
  expect(theme()).toBe('light');
});

it('keeps the picked theme whatever the phone says', async () => {
  phonePrefersDark(false);
  render(<SettingsScreen />);
  expect(
    within(screen.getByRole('group', { name: 'Darstellung' })).getByRole('radio', { name: 'Wie das Gerät' }),
  ).toBeChecked();
  await userEvent.click(screen.getByRole('radio', { name: 'Dunkel' }));
  expect(theme()).toBe('dark');
  applyTheme();
  expect(theme()).toBe('dark');
});
