import { t } from '../i18n';
import stations from '../generated/stations.json';
import { isOld } from '../time';
import { flightCategory } from './category';
import { useHidden } from '../useHidden';
import type { MetarFile } from './data';

type Report = MetarFile['reports'][number];

function ReportText({ report, time }: { report: Report | undefined; time: Date }) {
  if (!report) return <p className="hint">{t().metar.none}</p>;
  // The time is in the report itself. Only an outdated one is marked, in yellow.
  const outdated = isOld(report.observedAt, time);
  return (
    <code className={outdated ? 'outdated' : undefined} title={outdated ? t().weather.outdated : undefined}>
      {outdated && <span className="sr-only">{t().weather.outdated}</span>}
      <span>{report.raw}</span>
    </code>
  );
}

// An outdated report says nothing about the weather now, so it gets no category.
function Badge({ report, time }: { report: Report | undefined; time: Date }) {
  const category = report && !isOld(report.observedAt, time) ? flightCategory(report.raw) : null;
  return category && <span className={`category ${category.toLowerCase()}`}>{category}</span>;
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
      <p className="hint">{t().metar.hint}</p>
      <p className="hint">{t().metar.categories}</p>
      {failed && !file && <p role="status">{t().metar.unavailable}</p>}
      {failed && file && <p role="status">{t().metar.notUpdated}</p>}
      {shown.length === 0 && <p>{t().metar.noStation}</p>}
      {shown.map((station) => (
        <div key={station.id} className="metar">
          <h3>
            {station.name} ({station.id})
            <Badge report={file?.reports.find((report) => report.station === station.id)} time={time} />
          </h3>
          <ReportText
            report={file?.reports.find((report) => report.station === station.id)}
            time={time}
          />
        </div>
      ))}
    </section>
  );
}
