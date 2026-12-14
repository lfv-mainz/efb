import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Readings } from './Readings';
import { WeatherScreen } from './WeatherScreen';

const report = {
  observedAt: '2026-12-13T12:00:00.000Z',
  fetchedAt: '2026-12-13T12:05:00.000Z',
  windDirectionDeg: null,
  windSpeedKt: null,
  gustKt: null,
  temperatureC: null,
  dewPointC: null,
  pressureMslHpa: null,
};

it('keeps the cloud base short and links the DWD observations', async () => {
  render(<WeatherScreen load={async () => report} metar={() => new Promise<never>(() => {})} />);
  expect(await screen.findByText('Wolkenbasis GND')).toBeVisible();
  for (const label of ['Wolkenbasis GND', 'Wolkenbasis MSL', 'Druckhöhe EDFZ']) {
    expect(screen.getByText(label).parentElement).toHaveTextContent(/berechnet$/);
  }
  expect(screen.getByRole('link', { name: 'Messwerte beim DWD' })).toHaveAttribute(
    'href',
    'https://www.dwd.de/DE/leistungen/beobachtung/beobachtung.html',
  );
});
it('shows temperature, dew point and pressure as whole numbers', () => {
  const measure = (value: number) => ({ value, station: 'x', distanceM: 1500 });
  render(
    <Readings
      report={{
        observedAt: '2026-12-13T12:00:00.000Z',
        fetchedAt: '2026-12-13T12:05:00.000Z',
        temperatureC: measure(7.6),
        dewPointC: measure(-0.4),
        windDirectionDeg: null,
        windSpeedKt: null,
        gustKt: null,
        pressureMslHpa: measure(1021.4),
      }}
    />,
  );
  for (const text of ['8 °C', '0 °C', '1021 hPa']) expect(screen.getByText(text)).toBeVisible();
});
it('shows the pressure altitude of the airfield', () => {
  const measure = (value: number) => ({ value, station: 'x', distanceM: 1500 });
  const report = {
    observedAt: '2026-12-13T12:00:00.000Z',
    fetchedAt: '2026-12-13T12:05:00.000Z',
    temperatureC: null,
    dewPointC: null,
    windDirectionDeg: null,
    windSpeedKt: null,
    gustKt: null,
    pressureMslHpa: measure(993.25),
  };
  const view = render(<Readings report={report} />);
  expect(screen.getByText('Druckhöhe EDFZ')).toBeVisible();
  expect(screen.getByText('ca. 1300 ft')).toBeVisible();
  view.rerender(<Readings report={{ ...report, pressureMslHpa: null }} />);
  expect(screen.getByText('Druckhöhe EDFZ').parentElement).toHaveTextContent('–');
});
it('keeps cloud base and pressure altitude in the same grid as the measurements', () => {
  const report = {
    observedAt: '2026-12-13T12:00:00.000Z',
    fetchedAt: '2026-12-13T12:05:00.000Z',
    temperatureC: null,
    dewPointC: null,
    windDirectionDeg: null,
    windSpeedKt: null,
    gustKt: null,
    pressureMslHpa: null,
  };
  render(<Readings report={report} />);
  const cell = (label: string) => screen.getByText(label).parentElement!;
  const grid = cell('Windrichtung').parentElement;
  for (const label of ['Wolkenbasis GND', 'Wolkenbasis MSL', 'Druckhöhe EDFZ']) {
    expect(cell(label).parentElement).toBe(grid);
    expect(cell(label).className).toBe('');
  }
});
