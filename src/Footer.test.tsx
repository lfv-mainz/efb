import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Footer } from './Footer';

it("links the Impressum of the club's website", () => {
  render(<Footer />);
  expect(screen.getByRole('link', { name: 'Impressum' })).toHaveAttribute('href', 'https://edfz.de/impressum/');
});
it("links the privacy notice of the club's website", () => {
  render(<Footer />);
  expect(screen.getByRole('link', { name: 'Datenschutz' })).toHaveAttribute('href', 'https://edfz.de/datenschutz/');
});
