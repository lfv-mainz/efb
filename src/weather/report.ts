import { z } from 'zod';
import { isOld, minutesSince } from '../time';

const KMH_PER_KNOT = 1.852;

const measure = z
  .object({ value: z.number(), station: z.string(), distanceM: z.number() })
  .nullable();

export const reportSchema = z.object({
  observedAt: z.iso.datetime({ offset: true }),
  fetchedAt: z.iso.datetime(),
  temperatureC: measure,
  dewPointC: measure,
  windDirectionDeg: measure,
  windSpeedKt: measure,
  gustKt: measure,
  pressureMslHpa: measure,
});

export type WeatherReport = z.infer<typeof reportSchema>;
export type Measure = z.infer<typeof measure>;

const reading = z.number().nullish();
const response = z.object({
  weather: z.object({
    timestamp: z.iso.datetime({ offset: true }),
    source_id: z.number(),
    temperature: reading,
    dew_point: reading,
    wind_direction_10: reading,
    wind_speed_10: reading,
    wind_gust_speed_10: reading,
    pressure_msl: reading,
    fallback_source_ids: z.record(z.string(), z.number()).optional(),
  }),
  sources: z.array(z.object({ id: z.number(), station_name: z.string(), distance: z.number() })),
});

type Response = z.infer<typeof response>;
type Field = Exclude<keyof Response['weather'], 'timestamp' | 'source_id' | 'fallback_source_ids'>;

function read({ weather, sources }: Response, field: Field): Measure {
  const value = weather[field];
  if (value === null || value === undefined) return null;
  const id = weather.fallback_source_ids?.[field] ?? weather.source_id;
  const source = sources.find((item) => item.id === id);
  if (!source) throw new Error(`Weather response has no source ${id} for ${field}`);
  // Bright Sky cuts long names off inside a bracket, e.g. "Mainz-Lerchenberg (Z".
  const station = source.station_name.replace(/\s*\([^)]*$/, '');
  return { value, station, distanceM: source.distance };
}

const toKnots = (m: Measure): Measure =>
  m && { ...m, value: Math.round(m.value / KMH_PER_KNOT) };

export function parseBrightSky(json: unknown, fetchedAt: Date): WeatherReport {
  const data = response.parse(json);
  return {
    observedAt: data.weather.timestamp,
    fetchedAt: fetchedAt.toISOString(),
    temperatureC: read(data, 'temperature'),
    dewPointC: read(data, 'dew_point'),
    windDirectionDeg: read(data, 'wind_direction_10'),
    windSpeedKt: toKnots(read(data, 'wind_speed_10')),
    gustKt: toKnots(read(data, 'wind_gust_speed_10')),
    pressureMslHpa: read(data, 'pressure_msl'),
  };
}

export const ageMinutes = (report: WeatherReport, now: Date): number =>
  minutesSince(report.observedAt, now);

export const isStale = (report: WeatherReport, now: Date): boolean => isOld(report.observedAt, now);
