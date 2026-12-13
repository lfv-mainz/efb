import { t } from '../i18n';
import { useCallback, useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Icon } from '../navigation/Icon';
import { requestRefresh } from '../refresh';

// One button for "give me the latest": data on screen, and a new app version if one is waiting.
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

  const press = () => {
    if (needRefresh) return void updateServiceWorker(true);
    requestRefresh();
    void checkForUpdate();
  };

  return (
    <button
      type="button"
      className={needRefresh ? 'tool waiting' : 'tool'}
      aria-label={needRefresh ? t().header.refreshWaiting : t().header.refresh}
      onClick={press}
    >
      <Icon name="reload" />
    </button>
  );
}
