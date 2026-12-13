import { useSyncExternalStore } from 'react';
import { readStored, writeStored } from '../storage';

const KEY = 'efb.lang.v1';
export const LANGUAGE_CHOICES = ['system', 'de', 'en'] as const;
export type LanguageChoice = (typeof LANGUAGE_CHOICES)[number];
export type Language = 'de' | 'en';

const parse = (raw: unknown) => LANGUAGE_CHOICES.find((choice) => choice === raw) ?? null;
const listeners = new Set<() => void>();

export const chosenLanguage = (): LanguageChoice => readStored(KEY, parse) ?? 'system';

export function language(): Language {
  const choice = chosenLanguage();
  if (choice !== 'system') return choice;
  return navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en';
}

/** For dates and numbers. */
export const locale = () => (language() === 'de' ? 'de-DE' : 'en-GB');

export function chooseLanguage(choice: LanguageChoice): void {
  writeStored(KEY, choice);
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useLanguage = () => useSyncExternalStore(subscribe, language);
