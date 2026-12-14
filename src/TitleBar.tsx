import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** The place in the top bar for the title of the current page. */
export const TitleSlot = createContext<HTMLElement | null>(null);

/** Shows its content in the top bar, or in place where there is no bar. */
export function InTitleBar({ children }: { children: ReactNode }) {
  const slot = useContext(TitleSlot);
  if (!slot) return children;
  // What is inside stays where this puts it.
  return createPortal(<TitleSlot.Provider value={null}>{children}</TitleSlot.Provider>, slot);
}
