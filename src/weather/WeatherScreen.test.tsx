import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveReport } from './cache';
import fixture from './fixtures/brightsky.json';
import { parseBrightSky } from './report';
import { WeatherScreen } from './WeatherScreen';

const observed = Date.parse(fixture.weather.timestamp);
const at = (minutes: number) => () => new Date(observed + minutes * 60_000);
const report = (patch: object = {}) =>
  parseBrightSky({ ...fixture, weather: { ...fixture.weather, ...patch } }, at(0)());
const offline = () => Promise.reject(new TypeError('offline'));
const quiet = () => vi.spyOn(console, 'warn').mockImplementation(() => {});

describe('WeatherScreen', () => {
  beforeEach(() => vi.stubGlobal('fetch', () => new Promise<never>(() => {})));
  it('shows a fresh report as current', async () => {
    render(<WeatherScreen load={async () => report()} now={at(10)} />);
    expect(await screen.findByText('15 kt')).toBeVisible();
    expect(screen.queryByText('Veraltet')).toBeNull();
    expect(screen.getByText(/Deutscher Wetterdienst/)).toBeVisible();
    expect(screen.getByText('Luftdruck (NN, kein amtliches QNH)')).toBeVisible();
    expect(screen.getAllByText(/Ober-Olm, 4,5 km/).length).toBeGreaterThan(0);
  });
  it('shows the calculated cloud base and says that it is not measured', async () => {
    render(<WeatherScreen load={async () => report()} now={at(10)} />);
    expect(await screen.findByText('ca. 700 ft')).toBeVisible();
    expect(screen.getByText(/nicht gemessen/)).toBeVisible();
  });
  it('has no METAR links', () => {
    render(<WeatherScreen load={async () => report()} now={at(10)} />);
    expect(screen.queryByRole('link')).toBeNull();
  });
  it('marks an old report', async () => {
    render(<WeatherScreen load={async () => report()} now={at(61)} />);
    expect(await screen.findByText('Veraltet')).toBeVisible();
  });
  it('marks an old report as soon as the app returns, before the new fetch ends', async () => {
    let minutes = 10;
    const clock = () => at(minutes)();
    let calls = 0;
    const load = () => (++calls === 1 ? Promise.resolve(report()) : new Promise<never>(() => {}));
    render(<WeatherScreen load={load} now={clock} />);
    await screen.findByText('15 kt');
    minutes = 300; // the phone slept: no timer ran in between
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(screen.getByText('Veraltet')).toBeVisible();
  });
  it('shows a dash for a missing wind', async () => {
    render(<WeatherScreen load={async () => report({ wind_speed_10: null })} now={at(10)} />);
    expect(await screen.findByText('–')).toBeVisible();
    expect(screen.queryByText('0 kt')).toBeNull();
  });
  it('keeps the last report when offline', async () => {
    quiet();
    saveReport(report());
    render(<WeatherScreen load={offline} now={at(10)} />);
    expect(await screen.findByText('Keine Verbindung – letzter bekannter Stand')).toBeVisible();
    expect(screen.getByText('15 kt')).toBeVisible();
  });
  it('explains when there is nothing to show', async () => {
    quiet();
    render(<WeatherScreen load={offline} now={at(10)} />);
    expect(
      await screen.findByText(
        'Noch keine Wetterdaten. Bitte einmal mit Internetverbindung öffnen.',
      ),
    ).toBeVisible();
  });
});
