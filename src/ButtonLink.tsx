import type { ReactNode } from 'react';

// A link to another site, drawn as a button so that it is easy to hit. Opens in a new tab.
export function ButtonLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="action" href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
