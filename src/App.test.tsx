import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { App } from './App';
import { DISCLAIMER } from './disclaimer/Disclaimer';

it('asks for confirmation once', async () => {
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}));
  const first = render(<App />);
  expect(screen.getByText(DISCLAIMER)).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Verstanden' }));
  first.unmount();
  render(<App />);
  expect(screen.queryByRole('button', { name: 'Verstanden' })).toBeNull();
  expect(screen.getByText('Nur zur Abschätzung.')).toBeVisible();
  expect(screen.getByText('Electronic Flight Bag')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Einstellungen' })).toHaveAttribute('href', '#/einstellungen');
});

it('has one footer with the disclaimer of liability and the update status', () => {
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}));
  render(<App updateStatus={<p>Updatestand</p>} />);
  const footer = screen.getByRole('contentinfo');
  expect(footer).toHaveTextContent('Haftungsausschluss');
  expect(footer).toHaveTextContent('Keine Haftung für Richtigkeit, Vollständigkeit und Aktualität');
  expect(footer).toHaveTextContent('Updatestand');
});
