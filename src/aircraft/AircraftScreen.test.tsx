import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AircraftScreen } from './AircraftScreen';

const row = (name: RegExp) => screen.getByRole('link', { name });

it('keeps the list next to the selected aircraft and marks it', () => {
  render(<AircraftScreen registration="D-EUPS" />);
  expect(screen.getByRole('heading', { level: 1, name: 'D-EUPS' })).toBeVisible();
  expect(row(/D-EUPS/)).toHaveAttribute('aria-current', 'page');
  expect(row(/D-EUKS/)).not.toHaveAttribute('aria-current');
});
it('invites to pick one when nothing is selected', () => {
  render(<AircraftScreen />);
  expect(screen.getByRole('heading', { level: 1, name: 'Flugzeuge' })).toBeVisible();
  expect(screen.getByText('Flugzeug auswählen')).toBeInTheDocument();
});
