import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { language, type Language } from '../i18n/language';

const URL = 'https://nominatim.openstreetmap.org/reverse';
const TIMEOUT_MS = 8_000;
// Ask again only after moving this far (about 200 m) and not more often than this, as their rules ask.
const MOVED_DEG = 0.002;
const PAUSE_MS = 30_000;

const text = z.string().optional();
const schema = z.object({
  address: z.object({ road: text, house_number: text, village: text, town: text, city: text }).optional(),
});

/** The street at the position. This sends the position to OpenStreetMap. */
export async function fetchAddress(lat: number, lon: number, lang: Language, fetcher: typeof fetch = fetch): Promise<string | null> {
  const query = new URLSearchParams({ format: 'jsonv2', lat: lat.toFixed(5), lon: lon.toFixed(5), zoom: '18', 'accept-language': lang });
  const response = await fetcher(`${URL}?${query}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Address request failed with HTTP ${response.status}`);
  const found = schema.parse(await response.json()).address;
  if (!found) return null;
  const street = [found.road, found.house_number].filter(Boolean).join(' ');
  return [street, found.village ?? found.town ?? found.city].filter(Boolean).join(', ') || null;
}

export function useAddress(latitude: number, longitude: number): string | null {
  const [address, setAddress] = useState<string | null>(null);
  const asked = useRef<{ latitude: number; longitude: number; at: number }>(null);

  useEffect(() => {
    const last = asked.current;
    const moved = !last || Math.abs(last.latitude - latitude) > MOVED_DEG || Math.abs(last.longitude - longitude) > MOVED_DEG;
    if (!moved || (last && Date.now() - last.at < PAUSE_MS)) return;
    asked.current = { latitude, longitude, at: Date.now() };
    // Offline this fails, and the cached list of places stays.
    fetchAddress(latitude, longitude, language())
      .then(setAddress)
      .catch((error: unknown) => console.warn('Could not look up the address', error));
  }, [latitude, longitude]);

  return address;
}
