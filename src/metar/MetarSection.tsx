import stations from '../generated/stations.json';
import { isOld, minutesSince } from '../time';
import { useHidden } from '../useHidden';
import type { MetarFile } from './data';

const observed = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});

type Report = MetarFile['reports'][number];

function ReportText({ report, time }: { report: Report | undefined; time: Date }) {
  if (!report) return <p className="hint">Kein METAR vorhanden</p>;
  return (
    <>
      <code>{report.raw}</code>
      <p className="hint">
        {observed.format(new Date(report.observedAt))} UTC, vor{' '}
        {minutesSince(report.observedAt, time)} Minuten
        {isOld(report.observedAt, time) && <strong className="stale">Veraltet</strong>}
      </p>
    </>
  );
}

interface Props {
  file: MetarFile | null;
  failed: boolean;
  time: Date;
}

export function MetarSection({ file, failed, time }: Props) {
  const { hidden } = useHidden('efb.hiddenStations.v1');
  const shown = stations.filter((station) => !hidden.includes(station.id));

  return (
    <section aria-label="METAR">
      <h2>METAR</h2>
      {failed && !file && <p role="status">METAR derzeit nicht verfügbar.</p>}
      {failed && file && <p role="status">Nicht aktualisiert – letzter bekannter Stand</p>}
      {shown.length === 0 && <p>Keine Station ausgewählt</p>}
      {shown.map((station) => (
        <div key={station.id} className="metar">
          <h3>
            {station.name} ({station.id})
          </h3>
          <ReportText
            report={file?.reports.find((report) => report.station === station.id)}
            time={time}
          />
        </div>
      ))}
      <p className="hint">Nicht Finthen. Abruf nach Veröffentlichung, nur zwischen 06 und 20 Uhr.</p>
    </section>
  );
}
