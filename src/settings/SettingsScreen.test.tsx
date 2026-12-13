import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { AircraftList } from '../aircraft/AircraftList';
import { fleet } from '../aircraft/fleet';
import { MetarSection } from '../metar/MetarSection';
import { SettingsScreen } from './SettingsScreen';

const box = (name: RegExp) => screen.getByRole('checkbox', { name });

it('has everything selected at first', () => {
  render(<SettingsScreen />);
  for (const checkbox of screen.getAllByRole('checkbox')) expect(checkbox).toBeChecked();
  expect(box(/D-EUPS/)).toBeVisible();
  expect(box(/EDFH/)).toBeVisible();
});
it('hides a deselected aircraft and station everywhere', async () => {
  const settings = render(<SettingsScreen />);
  await userEvent.click(box(/D-EUPS/));
  await userEvent.click(box(/EDFH/));
  settings.unmount();
  render(<AircraftList aircraft={fleet} />);
  render(<MetarSection file={null} failed={false} time={new Date()} />);
  expect(screen.queryByRole('link', { name: /D-EUPS/ })).toBeNull();
  expect(screen.queryByRole('heading', { name: /EDFH/ })).toBeNull();
  expect(screen.getByRole('heading', { name: /EDDF/ })).toBeVisible();
});
