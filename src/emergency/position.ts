import { useCallback, useEffect, useState } from 'react';

export interface Fix {
  latitude: number;
  longitude: number;
  accuracy: number;
}
export type Position = { state: 'locating' } | { state: 'none' } | ({ state: 'found' } & Fix);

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

/** The position of the device while the page is open. It is not stored; see address.ts for the one lookup. */
export function usePosition() {
  const [position, setPosition] = useState<Position>({ state: 'locating' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!navigator.geolocation) return setPosition({ state: 'none' });
    setPosition({ state: 'locating' });
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) =>
        setPosition({ state: 'found', latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy }),
      (error) => {
        console.warn('Could not get the position', error);
        // A lost signal after a fix keeps the last known position on screen.
        setPosition((last) => (last.state === 'found' ? last : { state: 'none' }));
      },
      { enableHighAccuracy: true, timeout: 20_000 },
    );
    return () => navigator.geolocation?.clearWatch(watch);
  }, [attempt]);

  return { position, retry: useCallback(() => setAttempt((n) => n + 1), []) };
}
