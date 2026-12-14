import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { App } from './App';
import { RefreshButton } from './pwa/RefreshButton';
import { useLiveData } from './useLiveData';

const sw = vi.hoisted(() => ({ waiting: false, apply: vi.fn() }));
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [sw.waiting], updateServiceWorker: sw.apply }),
}));

it('has no refresh button in the header while there is nothing new to install', () => {
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}));
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Verstanden' }));
  expect(screen.queryByRole('button', { name: /Aktualisieren/ })).toBeNull();
});
it('offers a waiting version with a button, and installs it', () => {
  sw.waiting = true;
  render(<RefreshButton />);
  fireEvent.click(screen.getByRole('button', { name: 'Aktualisieren, neue Version verfügbar' }));
  expect(sw.apply).toHaveBeenCalledWith(true);
  sw.waiting = false;
});
it('fetches again when the connection returns', async () => {
  const source = { load: vi.fn(async () => 1), cached: () => null, save: () => {}, now: () => new Date(0) };
  renderHook(() => useLiveData(source));
  await act(async () => void window.dispatchEvent(new Event('online')));
  expect(source.load).toHaveBeenCalledTimes(2);
});
