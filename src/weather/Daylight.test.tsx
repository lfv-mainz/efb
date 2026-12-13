import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DaylightCells } from './Daylight';

const cell = (label: string) => screen.getByText(label).parentElement!;

it('shows local times with UTC, without counting down', () => {
  render(<DaylightCells time={new Date('2026-12-13T13:00:00Z')} />);
  expect(cell('Sonnenaufgang')).toHaveTextContent(/08:\d\d LCL.*07:\d\d UTC/);
  expect(cell('Sonnenuntergang')).toHaveTextContent(/16:\d\d LCL.*15:\d\d UTC/);
  expect(cell('Dämmerung bis')).toHaveTextContent(/1[67]:\d\d LCL.*1[56]:\d\d UTC$/);
});
