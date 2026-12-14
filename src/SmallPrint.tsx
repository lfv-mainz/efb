import type { ReactNode } from 'react';
import { t } from './i18n';

/** Sources and conditions of a result: folded away, under a line that stays in sight. */
export function SmallPrint({ children }: { children: ReactNode }) {
  return (
    <details className="smallprint">
      <summary>{t().smallPrint}</summary>
      {children}
    </details>
  );
}
