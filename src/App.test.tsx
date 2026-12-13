import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { App } from './App';
import { de } from './i18n/de';

it('asks for confirmation once', async () => {
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}));
  const first = render(<App />);
  expect(screen.getByText(de.disclaimer.text)).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Verstanden' }));
  first.unmount();
  render(<App />);
  expect(screen.queryByRole('button', { name: 'Verstanden' })).toBeNull();
  expect(screen.queryByText('Nur zur Abschätzung.')).toBeNull();
  expect(screen.getByRole('img', { name: 'Luftfahrtverein Mainz' }).getAttribute('src')).toContain('badge.png');
  expect(screen.getByText('Electronic Flight Bag')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Einstellungen' })).toHaveAttribute('href', '#/einstellungen');
  expect(screen.getByRole('link', { name: 'Notfall' })).toHaveAttribute('href', '#/notfall');
});

it('has one footer with the disclaimer of liability and nothing to press', () => {
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}));
  render(<App />);
  const footer = screen.getByRole('contentinfo');
  expect(footer).toHaveTextContent('Haftungsausschluss');
  expect(footer).toHaveTextContent('Keine Haftung für Richtigkeit, Vollständigkeit und Aktualität');
  expect(footer).not.toHaveTextContent(/Updates geprüft|Neu laden/);
  expect(footer.querySelector('button')).toBeNull();
});
