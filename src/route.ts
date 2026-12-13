import { useSyncExternalStore } from 'react';

export type Route =
  | { screen: 'weather' }
  | { screen: 'airport' }
  | { screen: 'contacts' }
  | { screen: 'settings' }
  | { screen: 'aircraft' }
  | { screen: 'detail'; registration: string };

export function parseRoute(hash: string): Route {
  const [, section, registration] = hash.split('/');
  if (section === 'flugplatz') return { screen: 'airport' };
  if (section === 'kontakte') return { screen: 'contacts' };
  if (section === 'einstellungen') return { screen: 'settings' };
  if (section !== 'flugzeuge') return { screen: 'weather' };
  return registration ? { screen: 'detail', registration } : { screen: 'aircraft' };
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash));
}
