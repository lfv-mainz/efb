import { cloudBaseFt } from './cloudBase';
import type { Measure, WeatherReport } from './report';

const decimal = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1, useGrouping: false });

const ROWS: { label: string; key: keyof WeatherReport; unit: string }[] = [
  { label: 'Windrichtung', key: 'windDirectionDeg', unit: '°' },
  { label: 'Windgeschwindigkeit', key: 'windSpeedKt', unit: ' kt' },
  { label: 'Böen', key: 'gustKt', unit: ' kt' },
  { label: 'Temperatur', key: 'temperatureC', unit: ' °C' },
  { label: 'Taupunkt', key: 'dewPointC', unit: ' °C' },
  { label: 'Luftdruck (NN, kein amtliches QNH)', key: 'pressureMslHpa', unit: ' hPa' },
];

function CloudBase({ report }: { report: WeatherReport }) {
  const feet = cloudBaseFt(report.temperatureC, report.dewPointC);
  return (
    <div>
      <dt>Wolkenuntergrenze (berechnet, über Grund)</dt>
      <dd>{feet === null ? '–' : `ca. ${feet} ft`}</dd>
      <dd className="hint">
        Faustformel aus Temperatur und Taupunkt, nicht gemessen. Gilt nur für Quellwolken, nicht für
        Hochnebel oder Schichtwolken.
      </dd>
    </div>
  );
}

export function Readings({ report }: { report: WeatherReport }) {
  return (
    <dl className="readings">
      {ROWS.map(({ label, key, unit }) => {
        const measure = report[key] as Measure;
        return (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{measure ? `${decimal.format(measure.value)}${unit}` : '–'}</dd>
            {measure && (
              <dd className="hint">
                {measure.station}, {decimal.format(measure.distanceM / 1000)} km
              </dd>
            )}
          </div>
        );
      })}
      <CloudBase report={report} />
    </dl>
  );
}
