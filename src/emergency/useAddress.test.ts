import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useAddress } from './address';

const reply = (road: string) => ({ ok: true, json: async () => ({ address: { road } }) });
const fetcher = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fetcher);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetcher.mockReset();
});
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const at = (latitude: number) => renderHook(({ lat }) => useAddress(lat, 8), { initialProps: { lat: latitude } });

it('never shows the street of a place left behind', async () => {
  fetcher.mockResolvedValueOnce(reply('Alte Straße')).mockRejectedValue(new Error('offline'));
  const hook = at(50);
  await wait(0);
  expect(hook.result.current).toBe('Alte Straße');
  hook.rerender({ lat: 50.5 }); // within the pause between two requests
  expect(hook.result.current).toBeNull();
  await wait(60_000);
  expect(hook.result.current).toBeNull();
});

it('asks again after a failed request, also without moving', async () => {
  fetcher.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(reply('Am Flugplatz'));
  const hook = at(50);
  await wait(0);
  expect(hook.result.current).toBeNull();
  await wait(45_000);
  expect(hook.result.current).toBe('Am Flugplatz');
  await wait(300_000);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
