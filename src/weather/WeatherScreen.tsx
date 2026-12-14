import { PageTitle } from '../PageTitle';
import { clock } from '../i18n/format';
import { t } from '../i18n';
import { ButtonLink } from '../ButtonLink';
import { Meteogram } from './Meteogram';
import { fetchMetar, loadMetar, saveMetar, type MetarFile } from '../metar/data';
import { MetarSection } from '../metar/MetarSection';
import { useLiveData } from '../useLiveData';
import { loadReport, saveReport } from './cache';
import { DaylightCells } from './Daylight';
import { fetchWeather } from './fetchWeather';
import { Readings } from './Readings';
import { ageMinutes, isStale, type WeatherReport } from './report';

/** When the values were observed; before the first ones, where they are from. */
function Observed({ report, time }: { report: WeatherReport | null; time: Date }) {
  if (!report) return 'Mainz-Finthen (EDFZ)';
  const observed = new Date(report.observedAt);
  return (
    <>
      {t().weather.asOf(clock(observed, 'UTC'), clock(observed, 'Europe/Berlin'), ageMinutes(report, time))}
      {isStale(report, time) && <strong className="stale">{t().weather.outdated}</strong>}
    </>
  );
}

interface Props {
  load?: () => Promise<WeatherReport>;
  metar?: () => Promise<MetarFile>;
  now?: () => Date;
}

const currentTime = () => new Date();
const latestMetar = () => fetchMetar();
const latestWeather = () => fetchWeather();

export function WeatherScreen({ load = latestWeather, metar = latestMetar, now = currentTime }: Props) {
  const weather = useLiveData({ load, cached: loadReport, save: saveReport, now });
  const metars = useLiveData({ load: metar, cached: loadMetar, save: saveMetar, now });
  const { data: report, status, time } = weather;

  return (
    <>
      <PageTitle title={t().weather.title}>
        <Observed report={report} time={time} />
      </PageTitle>
      {status === 'failed' && report && <p role="status">{t().weather.offline}</p>}
      {status === 'failed' && !report && <p role="status">{t().weather.noData}</p>}
      <div className="columns">
        <div>
          {report ? (
            <>
              <Readings report={report}>
                <DaylightCells time={time} />
              </Readings>
              <p className="hint">{t().weather.source}</p>
              <div className="buttons stacked">
                <ButtonLink
                  href="https://www.dwd.de/DE/leistungen/beobachtung/beobachtung.html"
                  icon="globe"
                  short="DWD"
                  title={t().weather.dwd}
                  wide
                />
              </div>
            </>
          ) : (
            <dl className="readings">
              <DaylightCells time={time} />
            </dl>
          )}
        </div>
        <div>
          <MetarSection file={metars.data} failed={metars.status === 'failed'} time={metars.time} />
        </div>
      </div>
      <Meteogram />
    </>
  );
}
