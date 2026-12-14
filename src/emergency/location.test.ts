import { expect, it, vi, afterEach, beforeEach, describe } from 'vitest';
import { nearest } from './nearby';
import { fromAirfield } from './Surroundings';
import { fetchAddress, useAddress } from './address';
import { act, renderHook } from '@testing-library/react';

describe('nearby', () => {
  const airfields = [
    { name: 'A', icao: 'EDAA', lat: 50.0, lon: 8.0 },
    { name: 'B', icao: 'EDBB', lat: 50.3, lon: 8.0 },
  ];

  it('finds the nearest airfield, with distance and direction as seen from it', () => {
    const near = nearest({ latitude: 50.02, longitude: 8.0 }, airfields);
    expect(near.name).toBe('A');
    expect(near.km).toBeCloseTo(2.22, 1);
    expect(near.direction).toBe(0);
    expect(nearest({ latitude: 50.0, longitude: 8.03 }, airfields).direction).toBe(2); // east of it
  });
});

describe('Surroundings', () => {
  it('knows glider fields and microlight strips, which have no ICAO code', () => {
    expect(fromAirfield(50.4232, 7.827)).toBe('bei Flugplatz Montabaur'); // gliding
    expect(fromAirfield(49.6556, 8.4738)).toBe('bei Ultraleichtfluggelände Bürstadt');
  });

  it('still gives the ICAO code where there is one', () => {
    expect(fromAirfield(49.9684, 8.1484)).toBe('bei Flugplatz Mainz-Finthen (EDFZ)');
  });
});

describe('address', () => {
  const answer = (body: unknown, ok = true) =>
    vi.fn(async () => ({ ok, status: ok ? 200 : 503, json: async () => body }) as Response);

  it('asks OpenStreetMap for the street at the position', async () => {
    const fetcher = answer({ address: { road: 'Am Flugplatz', house_number: '36', suburb: 'Finthen', city: 'Mainz' } });
    expect(await fetchAddress(49.96853, 8.14797, 'de', fetcher)).toBe('Am Flugplatz 36, Mainz');
    expect(String(fetcher.mock.calls[0]![0 as never])).toContain('nominatim.openstreetmap.org/reverse?');
  });

  it('copes with a place without a street, and with nothing at all', async () => {
    expect(await fetchAddress(1, 2, 'de', answer({ address: { village: 'Wackernheim' } }))).toBe('Wackernheim');
    expect(await fetchAddress(1, 2, 'de', answer({ error: 'Unable to geocode' }))).toBeNull();
  });

  it('fails loudly when the server does', async () => {
    await expect(fetchAddress(1, 2, 'de', answer({}, false))).rejects.toThrow('503');
  });
});

describe('useAddress', () => {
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
});
