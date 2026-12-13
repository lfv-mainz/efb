import { useRegisterSW } from 'virtual:pwa-register/react';

/** Saves the app for offline use also for someone who has not yet tapped past the disclaimer. */
export function OfflineStart() {
  useRegisterSW({ onRegisterError: (error) => console.warn('Service worker registration failed', error) });
  return null;
}
