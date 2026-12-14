import { useState } from 'react';
import { t } from '../i18n';

type Outcome = 'current' | 'found' | 'unreachable';

async function lookForUpdate(): Promise<Outcome> {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (!registration) return 'unreachable';
    await registration.update();
    return registration.installing || registration.waiting ? 'found' : 'current';
  } catch (error) {
    console.warn('Update check failed', error);
    return 'unreachable';
  }
}

/** Asks for a new app version; once one has arrived, the header offers to load it. */
export function UpdateCheck() {
  const [outcome, setOutcome] = useState<Outcome>();
  const words = t().settings.update;
  return (
    <section aria-label={words.title}>
      <h2>{words.title}</h2>
      <button type="button" onClick={() => void lookForUpdate().then(setOutcome)}>
        {words.check}
      </button>
      {outcome && <p role="status">{words[outcome]}</p>}
    </section>
  );
}
