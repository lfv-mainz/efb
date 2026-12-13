import { useSyncExternalStore } from 'react';

export type Route =
  | { screen: 'weather' }
  | { screen: 'airport' }
  | { screen: 'contacts' }
  | { screen: 'settings' }
  | { screen: 'emergency' }
  | { screen: 'mb' | 'tl'; registration?: string };

export function parseRoute(hash: string): Route {
  const [, section, registration] = hash.split('/');
  if (section === 'flugplatz') return { screen: 'airport' };
  if (section === 'kontakte') return { screen: 'contacts' };
  if (section === 'einstellungen') return { screen: 'settings' };
  if (section === 'notfall') return { screen: 'emergency' };
  // "flugzeuge" is the former name of this tab; installed apps may still point there.
  if (section !== 'mb' && section !== 'flugzeuge' && section !== 'tl') return { screen: 'weather' };
  const screen = section === 'tl' ? 'tl' : 'mb';
  return registration ? { screen, registration } : { screen };
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash));
}
