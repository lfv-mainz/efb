import { useCallback, useEffect, useState } from 'react';

import { useOnRefresh } from './refresh';

const TICK_MS = 60_000;

interface Source<T> {
  load: () => Promise<T>;
  cached: () => T | null;
  save: (value: T) => void;
  now: () => Date;
}

// Shows the stored value at once, then fetches. All functions must be stable references.
export function useLiveData<T>({ load, cached, save, now }: Source<T>) {
  const [data, setData] = useState(cached);
  const [status, setStatus] = useState<'loading' | 'ok' | 'failed'>('loading');
  const [time, setTime] = useState(now);

  const refresh = useCallback(async () => {
    setStatus('loading');
    // Timers are suspended in the background, so read the clock again right away.
    setTime(now());
    try {
      const next = await load();
      save(next);
      setData(next);
      setTime(now());
      setStatus('ok');
    } catch (error) {
      console.warn('Could not fetch live data', error);
      setStatus('failed');
    }
  }, [load, save, now]);

  useEffect(() => {
    void refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  useOnRefresh(refresh);

  useEffect(() => {
    const timer = setInterval(() => setTime(now()), TICK_MS);
    return () => clearInterval(timer);
  }, [now]);

  return { data, status, refresh, time };
}
