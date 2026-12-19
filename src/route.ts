import { useSyncExternalStore } from 'react';

export type Route =
  | { screen: 'weather' }
  | { screen: 'airport' }
  | { screen: 'contacts' }
  | { screen: 'settings' }
  | { screen: 'emergency' }
  | { screen: 'info' }
  | { screen: 'export' }
  | { screen: 'mb' | 'tl' | 'perf' | 'aircraft' | 'sheet'; registration?: string };

// "flugzeuge" is the former name of the M&B tab; installed apps may still point there.
// "speeds" is now part of the aircraft page; older links still lead there.
const AIRCRAFT_PAGES: Record<string, 'mb' | 'tl' | 'perf' | 'aircraft' | 'sheet'> = {
  mb: 'mb',
  flugzeuge: 'mb',
  tl: 'tl',
  leistung: 'perf',
  speeds: 'aircraft',
  steckbrief: 'aircraft',
  blatt: 'sheet',
};

export function parseRoute(hash: string): Route {
  const [, section, registration] = hash.split('/');
  if (section === 'flugplatz') return { screen: 'airport' };
  if (section === 'kontakte') return { screen: 'contacts' };
  if (section === 'einstellungen') return { screen: 'settings' };
  if (section === 'notfall') return { screen: 'emergency' };
  if (section === 'info') return { screen: 'info' };
  if (section === 'export') return { screen: 'export' };
  const screen = AIRCRAFT_PAGES[section ?? ''];
  if (!screen) return { screen: 'weather' };
  return registration ? { screen, registration } : { screen };
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash));
}
