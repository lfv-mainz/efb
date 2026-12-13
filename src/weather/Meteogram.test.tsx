import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Meteogram } from './Meteogram';

const URL = 'https://www.yr.no/en/content/2-2874225/meteogram.svg';
const image = () => screen.getByRole('img', { name: 'Meteogramm Mainz' });

it('shows the Yr meteogram for Mainz with its source', () => {
  render(<Meteogram />);
  expect(image()).toHaveAttribute('src', URL);
  expect(screen.getByText(/MET Norway.*CC BY 4\.0/)).toBeVisible();
});
it('says so when the picture cannot be loaded', () => {
  render(<Meteogram />);
  fireEvent.error(image());
  expect(screen.getByRole('status')).toHaveTextContent('Meteogramm derzeit nicht verfügbar');
});
it('opens full screen without leaving the app', () => {
  render(<Meteogram />);
  fireEvent.click(screen.getByRole('button', { name: 'Meteogramm Mainz vergrößern' }));
  expect(screen.getByRole('dialog', { name: 'Meteogramm Mainz' })).toBeVisible();
  expect(screen.queryByRole('link')).toBeNull();
});
