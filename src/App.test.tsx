import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { App } from './App';
import { de } from './i18n/de';

it('shows the disclaimer of liability at every start', async () => {
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}));
  const first = render(<App />);
  expect(screen.getByText(de.disclaimer.text)).toBeVisible();
  expect(de.disclaimer.text).toContain('Haftungsausschluss');
  expect(screen.queryByRole('link')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Verstanden' }));
  // The page's own title is in the top bar, like in an app.
  expect(screen.getByRole('banner')).toContainElement(screen.getByRole('heading', { level: 1 }));
  expect(screen.getByRole('img', { name: 'Luftfahrtverein Mainz' }).getAttribute('src')).toContain('badge.png');
  expect(screen.getByRole('link', { name: 'Notfall' })).toHaveAttribute('href', '#/notfall');
  first.unmount();
  render(<App />);
  expect(screen.getByRole('button', { name: 'Verstanden' })).toBeVisible();
});
it('stays on the emergency page when it is reloaded there', () => {
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}));
  location.hash = '#/notfall';
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: 'Notfall' })).toBeVisible();
  location.hash = '';
});
it('has no page footer; the disclaimer of liability is on the info page', async () => {
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}));
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Verstanden' }));
  expect(screen.queryByRole('contentinfo')).toBeNull();
  location.hash = '#/info';
  expect(await screen.findByText(/Haftungsausschluss/)).toBeVisible();
  location.hash = '';
});
