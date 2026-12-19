import type { ReactNode, Ref } from 'react';
import { InTitleBar } from './TitleBar';

interface Props {
  title: string;
  children: ReactNode;
  className?: string;
  /** A place beside the title for the page's own buttons. */
  actionRef?: Ref<HTMLSpanElement>;
}

/** The title of a page with the short line under it, the same everywhere. */
export function PageTitle({ title, children, className, actionRef }: Props) {
  const heading = (
    <>
      <h1 className={className}>{title}</h1>
      <p className="hint subtitle">{children}</p>
    </>
  );
  if (actionRef === undefined) return <InTitleBar>{heading}</InTitleBar>;
  return (
    <InTitleBar>
      <div className="aircraft-title">
        {heading}
        <span className="title-action">
          <span className="page-actions" ref={actionRef} />
        </span>
      </div>
    </InTitleBar>
  );
}
