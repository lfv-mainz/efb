import { useCallback, useEffect, useState } from 'react';
import { useNow } from '../useNow';

export interface Fix {
  latitude: number;
  longitude: number;
  accuracy: number;
}
/** A found position says how old it is; `stale` once it should not be read out as current. */
export type Position =
  { state: 'locating' } | { state: 'none' } | ({ state: 'found'; ageMin: number; stale: boolean } & Fix);
type Seen = { state: 'locating' } | { state: 'none' } | ({ state: 'found'; at: number } & Fix);

const CHECK_MS = 15_000;
const REFRESH_MS = 30_000;
const STALE_MS = 120_000;
const OPTIONS = { enableHighAccuracy: true, timeout: 20_000 };

/** Degrees and decimal minutes, as written in aviation: N 49° 58,11'. */
export function aviation(value: number, sides: 'NS' | 'EW', decimal: Intl.NumberFormat): string {
  const total = Math.abs(value);
  let degrees = Math.floor(total);
  let minutes = Math.round((total - degrees) * 6000) / 100;
  if (minutes >= 60) {
    degrees += 1;
    minutes -= 60;
  }
  const side = value < 0 ? sides[1]! : sides[0]!;
  const width = sides === 'EW' ? 3 : 2;
  return `${side} ${String(degrees).padStart(width, '0')}° ${minutes < 10 ? '0' : ''}${decimal.format(minutes)}'`;
}

const seen = ({ coords }: GeolocationPosition): Seen => ({
  state: 'found',
  latitude: coords.latitude,
  longitude: coords.longitude,
  accuracy: coords.accuracy,
  at: Date.now(),
});

/** The position of the device while the page is open. It is not stored; see address.ts for the one lookup. */
export function usePosition(): { position: Position; retry: () => void } {
  const [last, setLast] = useState<Seen>({ state: 'locating' });
  const [attempt, setAttempt] = useState(0);
  const now = useNow(CHECK_MS);
  const age = last.state === 'found' ? Math.max(0, now - last.at) : 0;

  useEffect(() => {
    if (!navigator.geolocation) return setLast({ state: 'none' });
    setLast({ state: 'locating' });
    const watch = navigator.geolocation.watchPosition(
      (fix) => setLast(seen(fix)),
      (error) => {
        console.warn('Could not get the position', error);
        // The last known position stays on screen; its age says how much to trust it.
        setLast((before) => (before.state === 'found' ? before : { state: 'none' }));
      },
      OPTIONS,
    );
    return () => navigator.geolocation?.clearWatch(watch);
  }, [attempt]);

  // A device that stands still may report nothing for a long time, so ask before calling it old.
  useEffect(() => {
    if (age < REFRESH_MS) return;
    navigator.geolocation?.getCurrentPosition?.(
      (fix) => setLast(seen(fix)),
      (error) => console.warn('Could not renew the position', error),
      { ...OPTIONS, maximumAge: 0 },
    );
  }, [now, age]);

  const position: Position =
    last.state === 'found' ? { ...last, ageMin: Math.floor(age / 60_000), stale: age >= STALE_MS } : last;
  return { position, retry: useCallback(() => setAttempt((n) => n + 1), []) };
}
