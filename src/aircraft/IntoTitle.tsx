import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Puts a page's buttons beside the callsign, in the place AircraftTitle offers. */
export function IntoTitle({ into, children }: { into: HTMLElement | null; children: ReactNode }) {
  return into ? createPortal(children, into) : null;
}
