import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Footer } from './Footer';

it('leads to the Info page, under a name that also says Impressum', () => {
  render(<Footer />);
  expect(screen.getByRole('link', { name: 'Info & Impressum' })).toHaveAttribute('href', '#/info');
});
