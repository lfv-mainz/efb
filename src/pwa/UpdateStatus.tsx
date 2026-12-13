import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { checkForUpdate, lastChecked } from './updateCheck';

const format = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' });

export function UpdateStatus() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();
  const [checked, setChecked] = useState(lastChecked);
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registered) => setRegistration(registered),
    onRegisterError: (error) => console.warn('Service worker registration failed', error),
  });

  useEffect(() => {
    if (!registration) return;
    const check = async () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return;
      await checkForUpdate(registration, new Date());
      setChecked(lastChecked());
    };
    void check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [registration]);

  return (
    <div className="update">
      {needRefresh && (
        <p role="status">
          Neue Version verfügbar{' '}
          <button type="button" onClick={() => void updateServiceWorker(true)}>
            Neu laden
          </button>
        </p>
      )}
      <p>
        Zuletzt auf Updates geprüft: {checked ? format.format(checked) : 'noch nie'}
      </p>
    </div>
  );
}
