import { useState } from 'react';
import { readStored, writeStored } from './storage';

const parseHidden = (raw: unknown): string[] | null =>
  Array.isArray(raw) && raw.every((item) => typeof item === 'string') ? raw : null;

// Stores what is hidden, not what is shown, so new entries appear by default.
export function useHidden(key: string) {
  const [hidden, setHidden] = useState(() => readStored(key, parseHidden) ?? []);

  const toggle = (id: string) => {
    const next = hidden.includes(id) ? hidden.filter((item) => item !== id) : [...hidden, id];
    writeStored(key, next);
    setHidden(next);
  };

  return { hidden, toggle };
}
