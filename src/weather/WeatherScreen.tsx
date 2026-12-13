import { fetchMetar, loadMetar, saveMetar, type MetarFile } from '../metar/data';
import { MetarSection } from '../metar/MetarSection';
import { useLiveData } from '../useLiveData';
import { loadReport, saveReport } from './cache';
import { fetchWeather } from './fetchWeather';
import { Readings } from './Readings';
import { ageMinutes, isStale, type WeatherReport } from './report';

const clock = (timeZone: string) =>
  new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone });
const utc = clock('UTC');
const local = clock('Europe/Berlin');

function Observed({ report, time }: { report: WeatherReport; time: Date }) {
  const observed = new Date(report.observedAt);
  return (
    <p>
      Stand {utc.format(observed)} UTC ({local.format(observed)} Ortszeit), vor{' '}
      {ageMinutes(report, time)} Minuten
      {isStale(report, time) && <strong className="stale">Veraltet</strong>}
    </p>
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
  const refresh = () => Promise.all([weather.refresh(), metars.refresh()]);

  return (
    <>
      <div className="title">
        <h1>Wetter</h1>
        <button type="button" onClick={() => void refresh()} disabled={status === 'loading'}>
          Aktualisieren
        </button>
      </div>
      {status === 'failed' && report && <p role="status">Keine Verbindung – letzter bekannter Stand</p>}
      {status === 'failed' && !report && (
        <p role="status">Noch keine Wetterdaten. Bitte einmal mit Internetverbindung öffnen.</p>
      )}
      <div className="columns">
        <div>
      {report && (
        <>
          <Observed report={report} time={time} />
          <Readings report={report} />
          <p className="hint">Datenquelle: Deutscher Wetterdienst (DWD), via Bright Sky</p>
        </>
      )}
        </div>
        <div>
      <MetarSection file={metars.data} failed={metars.status === 'failed'} time={metars.time} />
        </div>
      </div>
    </>
  );
}
