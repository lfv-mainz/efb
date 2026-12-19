import { useEffect, useState } from 'react';
import { fuelUnitFor } from '../aircraft/selection';
import { fromLitres, unitName } from '../fuelUnits';
import { number } from '../i18n/format';
import { given } from '../number';
import { t } from '../i18n';
import { readInputs } from '../mb/savedInputs';
import { IntoTitle } from '../aircraft/IntoTitle';
import { readStored, writeStored } from '../storage';
import { takeOverWeather } from '../tl/takeOverWeather';
import { loadReport } from '../weather/cache';
import type { WeatherReport } from '../weather/report';
import { Field } from '../tl/Fields';
import { TransferButton } from '../tl/TransferButton';
import type { Flight, Tanks } from './saved';

interface Props {
  registration: string;
  usableFuelL: number;
  /** False without a weighing: then there is no M&B to take the fuel from. */
  hasMb: boolean;
  flight: Flight;
  onFlight: (patch: Partial<Flight>) => void;
  tanks: Tanks;
  onTanks: (patch: Partial<Tanks>) => void;
  titleAction: HTMLElement | null;
}

// QNH and temperature as last taken from the weather; while the fields show them, they follow it.
export const WEATHER_KEY = 'efb.perf.fromWeather.v1';
// The standard atmosphere: 2 °C colder per 1000 ft.
const LAPSE_C_PER_1000_FT = 2;
const weatherStamp = (f: Pick<Flight, 'qnhHpa' | 'tempC'>) => `${f.qnhHpa}/${f.tempC}`;

/** QNH, and the temperature at cruise altitude estimated from the one on the ground; null without weather. */
export function fromWeather(flight: Flight, report: WeatherReport | null): Pick<Flight, 'qnhHpa' | 'tempC'> | null {
  if (!report) return null;
  const altitude = given(flight.altitudeFt);
  const elevation = given(flight.elevationFt);
  const ground = report.temperatureC?.value;
  const above = altitude - elevation;
  return {
    qnhHpa: report.pressureMslHpa ? String(Math.round(report.pressureMslHpa.value)) : '',
    tempC:
      ground !== undefined && Number.isFinite(above)
        ? String(Math.round(ground - (LAPSE_C_PER_1000_FT * above) / 1000) || 0)
        : '',
  };
}

/** The fuel typed into the M&B, of both tanks where there are two; '' without any. */
function fuelInMb(registration: string): string {
  const stored = readInputs(registration);
  const [main, second] = [stored?.fuelL.trim() ?? '', stored?.fuel2L.trim() ?? ''];
  return main !== '' && second !== '' ? number(given(main) + given(second)) : main || second;
}

export function Inputs({ registration, usableFuelL, hasMb, flight, onFlight, tanks, onTanks, titleAction }: Props) {
  const [noFuel, setNoFuel] = useState(false);
  const unit = fuelUnitFor(registration);
  const inMb = fuelInMb(registration);
  const changed = tanks.fromMb !== '' && inMb !== tanks.fromMb;
  // Fuel follows M&B until the pilot types their own: empty, or still what was taken over.
  const follow = hasMb && (tanks.fuelL === '' || tanks.fuelL === tanks.fromMb);
  useEffect(() => {
    if (follow && inMb !== tanks.fromMb) onTanks({ fuelL: inMb, fromMb: inMb });
  }, [follow, inMb]); // eslint-disable-line react-hooks/exhaustive-deps
  // The weather, newest first: what is stored at once, then what the network brings.
  const [report, setReport] = useState(loadReport);
  useEffect(() => {
    let live = true;
    void takeOverWeather().then(() => live && setReport(loadReport()));
    return () => {
      live = false;
    };
  }, []);
  const taken = readStored(WEATHER_KEY, (raw) => (typeof raw === 'string' ? raw : null));
  const weatherFollows = (flight.qnhHpa === '' && flight.tempC === '') || weatherStamp(flight) === taken;
  const weather = weatherFollows ? fromWeather(flight, report) : null;
  const target = weather ? weatherStamp(weather) : null;
  useEffect(() => {
    if (!weather || target === weatherStamp(flight)) return;
    writeStored(WEATHER_KEY, target);
    onFlight(weather);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = async () => {
    if (hasMb) {
      setNoFuel(inMb === '');
      if (inMb !== '') onTanks({ fuelL: inMb, fromMb: inMb });
    }
    await takeOverWeather();
    const latest = loadReport();
    setReport(latest);
    const taken = fromWeather(flight, latest);
    if (taken) {
      writeStored(WEATHER_KEY, weatherStamp(taken));
      onFlight(taken);
    }
  };
  const field = (label: string, key: keyof Flight, signed = false) => (
    <Field label={label} signed={signed} value={flight[key]} onChange={(value) => onFlight({ [key]: value })} />
  );

  return (
    <>
      <IntoTitle into={titleAction}>
        <TransferButton
          icon="reload"
          label={hasMb ? t().perf.refresh : t().tl.copyWeather}
          onClick={() => void refresh()}
        />
      </IntoTitle>
      {noFuel && <p className="hint">{t().perf.noMbFuel}</p>}
      {changed && <p className="notice">{t().tl.mbChanged}</p>}
      <div className="fields">
        {field(t().perf.altitude, 'altitudeFt')}
        {field(t().tl.qnh, 'qnhHpa')}
        {field(t().perf.temp, 'tempC', true)}
        {field(t().perf.elevation, 'elevationFt', true)}
        <Field label={t().perf.fuel(unitName(unit))} value={tanks.fuelL} onChange={(fuelL) => onTanks({ fuelL })} />
        {field(t().perf.reserve, 'reserveMin')}
      </div>
      {weatherFollows && report && <p className="hint">{t().perf.fromWeather}</p>}
      <p className="hint">
        {t().perf.inputHint} {t().perf.usable(`${number(fromLitres(usableFuelL, unit))} ${unitName(unit)}`)}
      </p>
    </>
  );
}
