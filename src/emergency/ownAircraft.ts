import { useAircraft, usePicked } from '../aircraft/selection';

/** The aircraft chosen in the top bar. No guessing: a wrong callsign is worse than a gap. */
export function useOwnAircraft() {
  const { listed } = useAircraft();
  const picked = usePicked();
  return listed.find((a) => a.registration === picked);
}
