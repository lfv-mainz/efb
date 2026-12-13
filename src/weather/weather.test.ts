import { describe, expect, it } from 'vitest';
import { loadReport, saveReport } from './cache';
import { fetchWeather } from './fetchWeather';
import fixture from './fixtures/brightsky.json';
import { isStale, parseBrightSky } from './report';

const fetchedAt = new Date('2026-12-13T11:40:00Z');
const parse = (json: unknown) => parseBrightSky(json, fetchedAt);
const report = parse(fixture);
const withWeather = (patch: object) => ({ ...fixture, weather: { ...fixture.weather, ...patch } });
const minutesAfterObservation = (min: number) =>
  new Date(Date.parse(report.observedAt) + min * 60_000);

describe('parseBrightSky', () => {
  it('converts km/h to whole knots', () => {
    expect(report.windSpeedKt?.value).toBe(15);
    expect(report.gustKt?.value).toBe(21);
  });
  it('names the station each value came from', () => {
    expect(report.temperatureC?.station).toBe('Mainz-Lerchenberg');
    expect(report.windSpeedKt?.station).toBe('Ober-Olm');
  });
  it('drops the cut-off suffix of long station names', () => {
    const sources = [{ id: 1, station_name: 'Mainz-Lerchenberg (Z', distance: 1 }, fixture.sources[1]];
    expect(parse({ ...fixture, sources }).temperatureC?.station).toBe('Mainz-Lerchenberg');
  });
  it('keeps a missing value missing', () => {
    expect(parse(withWeather({ wind_speed_10: null })).windSpeedKt).toBeNull();
    expect(parse(withWeather({ temperature: undefined })).temperatureC).toBeNull();
  });
  it('rejects an unexpected response', () => expect(() => parse({})).toThrow());
});

it.each([
  [60, false],
  [61, true],
  [-5, false],
  [-6, true],
])('age %i min is stale: %s', (min, stale) =>
  expect(isStale(report, minutesAfterObservation(min))).toBe(stale));

describe('cache', () => {
  it('returns the saved report', () => {
    saveReport(report);
    expect(loadReport()).toEqual(report);
  });
  it('ignores a cached report of the wrong shape', () => {
    localStorage.setItem('efb.weather.v1', '{"temperature":3}');
    expect(loadReport()).toBeNull();
  });
});

describe('fetchWeather', () => {
  it('returns a parsed report', async () => {
    const result = await fetchWeather(async () => Response.json(fixture), fetchedAt);
    expect(result).toEqual(report);
  });
  it('throws on HTTP 500', async () => {
    const failing = async () => new Response('', { status: 500 });
    await expect(fetchWeather(failing)).rejects.toThrow('500');
  });
});
