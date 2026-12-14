import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Webcam } from './airport/Webcam';
import { App } from './App';
import { RefreshButton } from './pwa/RefreshButton';
import { requestRefresh } from './refresh';
import { useLiveData } from './useLiveData';
import { WeatherScreen } from './weather/WeatherScreen';

const sw = vi.hoisted(() => ({ waiting: false, apply: vi.fn() }));
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [sw.waiting], updateServiceWorker: sw.apply }),
}));

it('has one refresh button in the header, next to the settings', () => {
  localStorage.setItem('efb.disclaimer.v1', 'true');
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}));
  const onRefresh = vi.fn();
  window.addEventListener('efb:refresh', onRefresh);
  render(<App />);
  const button = screen.getByRole('button', { name: 'Aktualisieren' });
  expect(button.closest('header')).not.toBeNull();
  fireEvent.click(button);
  expect(onRefresh).toHaveBeenCalledOnce();
  window.removeEventListener('efb:refresh', onRefresh);
});
it('reloads weather and METAR', async () => {
  const load = vi.fn(() => new Promise<never>(() => {}));
  const metar = vi.fn(() => new Promise<never>(() => {}));
  render(<WeatherScreen load={load} metar={metar} />);
  await act(async () => requestRefresh());
  expect(load).toHaveBeenCalledTimes(2);
  expect(metar).toHaveBeenCalledTimes(2);
});
it('reloads the webcam picture', () => {
  let time = 1000;
  render(<Webcam now={() => new Date(time)} />);
  time = 2000;
  act(() => requestRefresh());
  expect(screen.getByRole('img').getAttribute('src')).toContain('upd=2000');
});
it('installs a waiting version with the same button, and says so', () => {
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
