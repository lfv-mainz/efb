import { t } from '../i18n';
import type { Row } from './evaluate';

const percent = (part: number, whole: number) => `${Math.min(100, (part / whole) * 100)}%`;

/** The distance on the runway: ground roll dark, the rest up to 15 m light. */
export function Reserve({ name, row }: { name: string; row: Row }) {
  if ('reason' in row) return null;
  return (
    <div className={row.fits ? 'reserve' : 'reserve bad'}>
      <p>{t().tl.reserve(name, row.distanceM, row.lengthM)}</p>
      <div className="runway-bar" aria-hidden="true">
        <span style={{ width: percent(row.distanceM, row.lengthM) }} />
        <span style={{ width: percent(row.rollM, row.lengthM) }} />
      </div>
    </div>
  );
}
