import { useStored } from './useStored';

const parseHidden = (raw: unknown): string[] | null =>
  Array.isArray(raw) && raw.every((item) => typeof item === 'string') ? raw : null;

// Stores what is hidden, not what is shown, so new entries appear by default.
export function useHidden(key: string) {
  const [hidden, setHidden] = useStored(key, parseHidden, []);
  const toggle = (id: string) =>
    setHidden((before) => (before.includes(id) ? before.filter((item) => item !== id) : [...before, id]));
  return { hidden, toggle };
}
