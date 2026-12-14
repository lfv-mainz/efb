import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { fleet } from '../aircraft/fleet';
import { MbScreen } from '../mb/MbScreen';
import { MetarSection } from '../metar/MetarSection';
import { SettingsScreen } from './SettingsScreen';

const box = (name: RegExp) => screen.getByRole('checkbox', { name });

it('has everything selected at first', () => {
  render(<SettingsScreen />);
  for (const checkbox of screen.getAllByRole('checkbox')) expect(checkbox).toBeChecked();
  expect(box(/D-EUKS/)).toBeVisible();
  expect(box(/EDFH/)).toBeVisible();
});
it('hides a deselected aircraft and station everywhere', async () => {
  const settings = render(<SettingsScreen />);
  await userEvent.click(box(/D-EUKS/));
  await userEvent.click(box(/EDFH/));
  settings.unmount();
  render(<MbScreen />);
  render(<MetarSection file={null} failed={false} time={new Date()} />);
  expect(screen.queryByRole('link', { name: /D-EUKS/ })).toBeNull();
  expect(screen.queryByRole('heading', { name: /EDFH/ })).toBeNull();
  expect(screen.getByRole('heading', { name: /EDDF/ })).toBeVisible();
});
const planes = () => within(screen.getByRole('region', { name: 'Flugzeuge' })).getAllByRole('listitem');

it('lists all planes with what the app can do for each', () => {
  render(<SettingsScreen />);
  expect(planes()).toHaveLength(fleet.length);
  const item = (call: string) => planes().find((li) => li.textContent!.startsWith(call))!;
  expect(within(item('D-EUKS')).getByText('M&B')).toHaveClass('flag');
  expect(within(item('D-EUKS')).getByText('Start/Ldg')).toHaveClass('flag');
  expect(within(item('D-EUKS')).getByText('Leistung')).toHaveClass('flag');
  expect(within(item('D-EUPS')).getByText('M&B')).toHaveClass('flag');
  expect(within(item('D-ETIK')).getByText('Start/Ldg')).toHaveClass('flag');
  expect(within(item('D-ETIK')).getByText('Leistung')).toHaveClass('flag');
  // The WT9 has no weighing yet, only its speeds.
  expect(within(item('D-MMZI')).getByText('Speeds')).toHaveClass('flag');
  expect(within(item('D-MMZI')).queryByText('M&B')).toBeNull();
});
it('lists the callsigns in alphabetical order', () => {
  render(<SettingsScreen />);
  const calls = planes().map((li) => li.textContent!.slice(0, 6));
  expect(calls).toEqual(calls.toSorted());
});

it('names the pages in English on an English device', () => {
  Object.defineProperty(navigator, 'language', { get: () => 'en-GB', configurable: true });
  render(<SettingsScreen />);
  expect(screen.getAllByText('Performance').length).toBeGreaterThan(0);
  expect(screen.queryByText('Leistung')).toBeNull();
  Object.defineProperty(navigator, 'language', { get: () => 'de-DE', configurable: true });
});
