import { useEffect } from 'react';

/** Runs `action` when the app comes back to the front or gets a connection again. */
export function useOnReturn(action: () => unknown): void {
  useEffect(() => {
    const back = () => {
      if (document.visibilityState === 'visible') void action();
    };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('online', back);
    return () => {
      document.removeEventListener('visibilitychange', back);
      window.removeEventListener('online', back);
    };
  }, [action]);
}
