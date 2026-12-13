import { pickedAircraft, useAircraft } from '../aircraft/selection';

/** The plane last tapped in M&B or Start/Ldg. No guessing: a wrong callsign is worse than a gap. */
export function useOwnAircraft() {
  const { listed } = useAircraft(undefined);
  const picked = pickedAircraft();
  return listed.find((a) => a.registration === picked);
}
