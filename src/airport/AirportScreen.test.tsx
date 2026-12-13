import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AirportScreen } from './AirportScreen';

it('offers webcam, phone numbers, online services and briefing pages', () => {
  render(<AirportScreen />);
  expect(screen.getByRole('button', { name: 'Webcam neu laden' })).toBeVisible();
  expect(screen.getByRole('img', { name: 'Webcam Flugplatz Mainz-Finthen' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Flugleitung anrufen +49 6131 55450-45' })).toHaveAttribute('href', 'tel:+4961315545045');
  expect(screen.getByRole('link', { name: 'Reservierungssystem' })).toHaveAttribute('href', 'https://fly-mainz.de/');
  expect(screen.getByRole('link', { name: 'PPR und Fliegen ohne Betriebsleiter' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'LfV-Cloud' })).toHaveAttribute('href', 'https://lfv-mainz.cloud/');
  expect(screen.getByRole('link', { name: 'Lärmschutz' })).toBeVisible();
});
