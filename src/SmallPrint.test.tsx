import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SmallPrint } from './SmallPrint';

it('keeps the sources folded away under a line that says these are estimates', () => {
  render(
    <SmallPrint>
      <p>Flughandbuch Seite 5</p>
    </SmallPrint>,
  );
  expect(screen.getByText('Nur zur Abschätzung – Flughandbuch maßgeblich')).toBeVisible();
  expect(screen.getByText('Flughandbuch Seite 5')).not.toBeVisible();
});
