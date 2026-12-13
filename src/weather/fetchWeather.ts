import { parseBrightSky, type WeatherReport } from './report';

const URL_EDFZ = 'https://api.brightsky.dev/current_weather?lat=49.97&lon=8.15';
const TIMEOUT_MS = 10_000;

export async function fetchWeather(
  fetcher: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<WeatherReport> {
  const response = await fetcher(URL_EDFZ, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Weather request failed with HTTP ${response.status}`);
  return parseBrightSky(await response.json(), now);
}
