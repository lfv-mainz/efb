import { t } from '../i18n';
import stations from '../generated/stations.json';
import { isOld, minutesSince } from '../time';
import { flightCategory } from './category';
import { useHidden } from '../useHidden';
import type { MetarFile } from './data';

type Report = MetarFile['reports'][number];

// Older than this, a report says nothing useful any more and is left out.
const HIDE_AFTER_MIN = 180;

function ReportText({ report, time }: { report: Report | undefined; time: Date }) {
  const words = t().metar;
  if (!report) return <p className="hint">{words.none}</p>;
  if (!isOld(report.observedAt, time)) {
    return (
      <code>
        <span>{report.raw}</span>
      </code>
    );
  }
  // A negative age means a wrong device clock: outdated, but no saying how much.
  const minutes = minutesSince(report.observedAt, time);
  const age = minutes < 0 ? null : words.age(Math.floor(minutes / 60), minutes % 60);
  if (age && minutes > HIDE_AFTER_MIN) return <p className="hint">{words.tooOld(age)}</p>;
  return (
    <>
      <p>
        <span className="stale">{age ? `${t().weather.outdated}, ${age}` : t().weather.outdated}</span>
      </p>
      <code className="outdated">
        <span>{report.raw}</span>
      </code>
    </>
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
