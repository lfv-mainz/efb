import { useSyncExternalStore } from 'react';

const watch = (changed: () => void) => {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};

export const useDark = () => useSyncExternalStore(watch, () => document.documentElement.dataset.theme === 'dark');
