import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { language, type Language } from '../i18n/language';
import { useNow } from '../useNow';

const URL = 'https://nominatim.openstreetmap.org/reverse';
const TIMEOUT_MS = 8_000;
// Ask again only after moving this far (about 200 m) and not more often than this, as their rules ask.
const MOVED_DEG = 0.002;
// Rough is enough: the answer is shown up to about 500 m from where it was asked.
const NEAR_DEG = 0.005;
const PAUSE_MS = 30_000;

const text = z.string().optional();
const schema = z.object({
  address: z.object({ road: text, house_number: text, village: text, town: text, city: text }).optional(),
});

/** The street at the position. This sends the position to OpenStreetMap. */
export async function fetchAddress(
  lat: number,
  lon: number,
  lang: Language,
  fetcher: typeof fetch = fetch,
): Promise<string | null> {
  const query = new URLSearchParams({
    format: 'jsonv2',
    lat: lat.toFixed(5),
    lon: lon.toFixed(5),
    zoom: '18',
    'accept-language': lang,
  });
  const response = await fetcher(`${URL}?${query}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Address request failed with HTTP ${response.status}`);
  const found = schema.parse(await response.json()).address;
  if (!found) return null;
  const street = [found.road, found.house_number].filter(Boolean).join(' ');
  return [street, found.village ?? found.town ?? found.city].filter(Boolean).join(', ') || null;
}

interface Request {
  latitude: number;
  longitude: number;
  at: number;
  failed: boolean;
}

const within = (deg: number, a: { latitude: number; longitude: number }, latitude: number, longitude: number) =>
  Math.abs(a.latitude - latitude) <= deg && Math.abs(a.longitude - longitude) <= deg;

export function useAddress(latitude: number, longitude: number, allowed = true): string | null {
  const [found, setFound] = useState<{ address: string | null; latitude: number; longitude: number } | null>(null);
  const asked = useRef<Request>(null);
  const now = useNow(PAUSE_MS / 2);

  useEffect(() => {
    if (!allowed) return;
    const last = asked.current;
    if (last) {
      const answeredHere = !last.failed && within(MOVED_DEG, last, latitude, longitude);
      if (answeredHere || Date.now() - last.at < PAUSE_MS) return;
    }
    const request: Request = { latitude, longitude, at: Date.now(), failed: false };
    asked.current = request;
    // Offline this fails; it is tried again, and the distance to the airfield stays meanwhile.
    fetchAddress(latitude, longitude, language())
      .then((address) => {
        if (asked.current === request) setFound({ address, latitude, longitude });
      })
      .catch((error: unknown) => {
        request.failed = true;
        console.warn('Could not look up the address', error);
      });
  }, [latitude, longitude, allowed, now]);

  // A street left behind is worse than none.
  return found && within(NEAR_DEG, found, latitude, longitude) ? found.address : null;
}
