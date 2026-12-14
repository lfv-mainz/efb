import type { ReactNode } from 'react';
import type { Cruise } from '../../scripts/cruise-schema';
import { number } from '../i18n/format';
import { t } from '../i18n';
import type { Segment, Setting } from './calc';
import type { Trips } from './evaluate';

const fixed = (value: number) => number(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const up = (value: number) => Math.ceil(value - 1e-6) || 0;
const clock = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

function Table({ name, columns, children }: { name: string; columns: string[]; children: ReactNode }) {
  return (
    <section>
      <h2>{name}</h2>
      <table className="distances performance" aria-label={name}>
        <thead>
          <tr>
            <td />
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </section>
  );
}

const Rpm = ({ setting }: { setting: Setting }) => (
  <>
    {setting.rpm}
    {setting.propRpm !== null && <span className="second"> ({setting.propRpm})</span>}
  </>
);

export function CruiseTable({ settings }: { settings: Setting[] }) {
  const words = t().perf;
  return (
    <Table name={words.cruise} columns={[words.rpm, words.mp, words.flow, words.ktas]}>
      {settings.map((s) => (
        <tr key={s.name}>
          <th scope="row">
            {s.name}
            {s.noEco && ' *'}
          </th>
          <td>
            <Rpm setting={s} />
          </td>
          <td>{s.mpInHg === null ? '–' : fixed(s.mpInHg)}</td>
          <td>{fixed(s.fuelLph)}</td>
          <td>{s.ktas ?? '–'}</td>
        </tr>
      ))}
    </Table>
  );
}

export function TripTable({ trips }: { trips: Trips }) {
  const words = t().perf;
  return (
    <Table name={words.endurance} columns={[words.time, words.range, words.planFlow, words.reserveL]}>
      {trips.rows.map(({ setting, trip }) => (
        <tr key={setting.name}>
          <th scope="row">{setting.name}</th>
          {trip ? (
            <>
              <td>{clock(trip.timeMin)}</td>
              <td>{trip.rangeNm ?? '–'}</td>
              <td>{fixed(setting.planLph)}</td>
              <td>{fixed(trip.reserveL)}</td>
            </>
          ) : (
            <td colSpan={4} className="bad">
              {words.short}
            </td>
          )}
        </tr>
      ))}
    </Table>
  );
}

export function SegmentTable({ climb, descent }: { climb: Segment | null; descent: Segment | null | undefined }) {
  const words = t().perf;
  const rows = [
    [words.climb, climb],
    [words.descent, descent],
  ] as const;
  return (
    <Table name={words.segments} columns={[words.minutes, words.litres, words.range]}>
      {rows.filter(([, segment]) => segment !== undefined).map(([name, segment]) => (
        <tr key={name}>
          <th scope="row">{name}</th>
          {segment ? (
            <>
              <td>{up(segment.timeMin)}</td>
              <td>{fixed(up(segment.fuelL * 10) / 10)}</td>
              <td>{up(segment.distanceNm)}</td>
            </>
          ) : (
            <td colSpan={3}>{words.aboveChart}</td>
          )}
        </tr>
      ))}
    </Table>
  );
}

export function SegmentHint({ cruise }: { cruise: Cruise }) {
  const { climb, descent } = cruise;
  const speeds = climb.speedsKias.map(([ft, kias]) => t().perf.speedUpTo(kias, ft)).join(', ');
  return (
    <p className="hint">
      {t().perf.climbHint(speeds, climb.isaStepC, climb.percent)}{' '}
      {t().perf.descentHint(descent.speedKias, descent.rateFtPerMin, descent.rpm, descent.mpInHg)}
    </p>
  );
}
