import { expect, it, vi } from 'vitest';
import { fetchAddress } from './address';

const answer = (body: unknown, ok = true) => vi.fn(async () => ({ ok, status: ok ? 200 : 503, json: async () => body }) as Response);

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
