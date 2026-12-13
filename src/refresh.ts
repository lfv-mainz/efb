import { useEffect } from 'react';

// The header button asks whatever is on screen to fetch again, without reloading the page.
const EVENT = 'efb:refresh';

export const requestRefresh = (): void => {
  window.dispatchEvent(new Event(EVENT));
};

/** `action` must be a stable reference or cheap to re-subscribe. */
export function useOnRefresh(action: () => unknown): void {
  useEffect(() => {
    const listener = () => void action();
    window.addEventListener(EVENT, listener);
    return () => window.removeEventListener(EVENT, listener);
  }, [action]);
}
