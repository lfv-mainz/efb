import type { ReactNode } from 'react';
import { InTitleBar } from './TitleBar';

interface Props {
  title: string;
  children: ReactNode;
  className?: string;
}

/** The title of a page with the short line under it, the same everywhere. */
export function PageTitle({ title, children, className }: Props) {
  return (
    <InTitleBar>
      <h1 className={className}>{title}</h1>
      <p className="hint subtitle">{children}</p>
    </InTitleBar>
  );
}
