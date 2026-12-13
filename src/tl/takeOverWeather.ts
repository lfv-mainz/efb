import { t } from '../i18n';
import { type Measure, type WeatherReport } from '../weather/report';
import { loadReport, saveReport } from '../weather/cache';
import { fetchWeather } from '../weather/fetchWeather';
import type { Conditions } from './saved';

const text = (measure: Measure) => (measure ? String(Math.round(measure.value) || 0) : '');

async function latestReport(): Promise<WeatherReport | null> {
  try {
    const report = await fetchWeather();
    saveReport(report);
    return report;
  } catch (error) {
    console.warn('Could not fetch the weather; using the last known one', error);
    return loadReport();
  }
}

/** The current weather, or the last known one, as entries for the conditions. */
export async function takeOverWeather(): Promise<{ patch: Partial<Conditions>; note: string }> {
  const report = await latestReport();
  if (!report) return { patch: {}, note: t().tl.noWeather };
  return {
    patch: {
      asOf: report.observedAt,
      tempC: text(report.temperatureC),
      qnhHpa: text(report.pressureMslHpa),
      windDirectionDeg: text(report.windDirectionDeg),
      windKt: text(report.windSpeedKt),
      gustKt: text(report.gustKt),
    },
    note: t().tl.pressureHint,
  };
}
