import { useState } from 'react';
import { readStored, writeStored } from './storage';

/** State that stays on this device under `key`. `parse` returns null for anything it cannot use. */
export function useStored<T>(key: string, parse: (raw: unknown) => T | null, initial: T) {
  const [value, setValue] = useState(() => readStored(key, parse) ?? initial);
  const update = (next: T | ((previous: T) => T)) =>
    setValue((previous) => {
      const resolved = typeof next === 'function' ? (next as (previous: T) => T)(previous) : next;
      writeStored(key, resolved);
      return resolved;
    });
  return [value, update] as const;
}
