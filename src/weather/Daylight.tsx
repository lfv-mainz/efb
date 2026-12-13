import { clock } from '../i18n/format';
import { t } from '../i18n';
import { daylight } from './sun';

/** Cells for the readings table, calculated on the device and so there without a connection. */
export function DaylightCells({ time }: { time: Date }) {
  const { sunrise, sunset, duskEnd } = daylight(time);
  const cells = [
    { label: t().weather.sunrise, at: sunrise },
    { label: t().weather.sunset, at: sunset },
    { label: t().weather.duskUntil, at: duskEnd },
  ];
  return (
    <>
      {cells.map(({ label, at }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{clock(at, 'Europe/Berlin')} LCL</dd>
          <dd className="hint">{clock(at, 'UTC')} UTC</dd>
        </div>
      ))}
    </>
  );
}
