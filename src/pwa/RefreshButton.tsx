import { t } from '../i18n';
import { useCallback, useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Icon } from '../navigation/Icon';

// Looks for a new app version, and offers it with a button once one is waiting. The data on
// screen fetches itself: on opening a page, on coming back and when the connection returns.
export function RefreshButton() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registered) => setRegistration(registered),
    onRegisterError: (error) => console.warn('Service worker registration failed', error),
  });

  const checkForUpdate = useCallback(async () => {
    if (!registration || document.visibilityState !== 'visible' || !navigator.onLine) return;
    try {
      await registration.update();
    } catch (error) {
      console.warn('Update check failed', error);
    }
  }, [registration]);

  useEffect(() => {
    void checkForUpdate();
    document.addEventListener('visibilitychange', checkForUpdate);
    return () => document.removeEventListener('visibilitychange', checkForUpdate);
  }, [checkForUpdate]);

  if (!needRefresh) return null;

  return (
    <button
      type="button"
      className="tool waiting"
      aria-label={t().header.refreshWaiting}
      onClick={() => void updateServiceWorker(true)}
    >
      <Icon name="reload" />
    </button>
  );
}
