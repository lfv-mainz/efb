import { number } from '../i18n/format';
import { t } from '../i18n';
import type { ReactNode } from 'react';
import { pressureAltitude } from '../tl/calc';
import performance from '../generated/performance.json';
import { cloudBaseFt } from './cloudBase';
import type { Measure, WeatherReport } from './report';

interface Row {
  label: 'windDirection' | 'wind' | 'gust' | 'temperature' | 'dewPoint' | 'pressure';
  key: keyof WeatherReport;
  unit: string;
  note?: 'notQnh';
  /** Shown without decimals. */
  whole?: boolean;
}

const ROWS: Row[] = [
  { label: 'windDirection', key: 'windDirectionDeg', unit: '°' },
  { label: 'wind', key: 'windSpeedKt', unit: ' kt' },
  { label: 'gust', key: 'gustKt', unit: ' kt' },
  { label: 'temperature', key: 'temperatureC', unit: ' °C', whole: true },
  { label: 'dewPoint', key: 'dewPointC', unit: ' °C', whole: true },
  { label: 'pressure', key: 'pressureMslHpa', unit: ' hPa', whole: true, note: 'notQnh' },
];

// Above sea level: above ground plus the elevation of EDFZ, rounded like the base itself.
const aboveSea = (feet: number) => Math.round((feet + performance.runways[0]!.elevationFt) / 100) * 100;

// Two cells: above ground, and above sea level for the altimeter.
function CloudBase({ report }: { report: WeatherReport }) {
  const feet = cloudBaseFt(report.temperatureC, report.dewPointC);
  const show = (value: number) => (feet === null ? '–' : t().weather.about(value));
  return (
    <>
      <div>
        <dt>{t().weather.cloudGnd}</dt>
        <dd>{show(feet ?? 0)}</dd>
        <dd className="hint">{t().weather.calculated}</dd>
      </div>
      <div>
        <dt>{t().weather.cloudMsl}</dt>
        <dd>{show(aboveSea(feet ?? 0))}</dd>
        <dd className="hint">{t().weather.calculated}</dd>
      </div>
    </>
  );
}

// From the DWD air pressure, which is close to QNH but not the official value.
function PressureAltitude({ report }: { report: WeatherReport }) {
  const pressure = report.pressureMslHpa;
  const feet = pressure && Math.round(pressureAltitude(performance.runways[0]!.elevationFt, pressure.value) / 10) * 10;
  return (
    <div>
      <dt>{t().weather.pressureAltitude}</dt>
      <dd>{feet === null ? '–' : t().weather.about(feet)}</dd>
      <dd className="hint">{t().weather.calculated}</dd>
    </div>
  );
}

export function Readings({ report, children }: { report: WeatherReport; children?: ReactNode }) {
  return (
    <dl className="readings">
      {ROWS.map(({ label, key, unit, note, whole }) => {
        const measure = report[key] as Measure;
        return (
          <div key={key}>
            <dt>{t().weather[label]}</dt>
            <dd>{measure ? `${number(whole ? Math.round(measure.value) || 0 : measure.value)}${unit}` : '–'}</dd>
            {note && <dd className="hint">{t().weather[note]}</dd>}
            {measure && (
              <dd className="hint">
                {measure.station}, {number(measure.distanceM / 1000)} km
              </dd>
            )}
          </div>
        );
      })}
      <CloudBase report={report} />
      <PressureAltitude report={report} />
      {children}
    </dl>
  );
}
