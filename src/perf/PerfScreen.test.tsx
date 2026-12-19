import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { PerfScreen } from './PerfScreen';

const box = (name: RegExp) => screen.getByRole('textbox', { name });
const type = (name: RegExp, value: string) => userEvent.type(box(name), value);
const table = (name: string) => screen.getByRole('table', { name });
const row = (name: string, start: string) => within(table(name)).getByRole('row', { name: new RegExp(`^${start}`) });
const cells = (name: string, start: string) =>
  within(row(name, start))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
const enterFlight = async (altitude = '4500', temp = '10') => {
  await type(/Reiseflughöhe/, altitude);
  await type(/QNH/, '1013');
  await type(/Temp/, temp);
};
const saveLoading = (fuelL: string) =>
  localStorage.setItem(
    'efb.mb.loading.v1.D-EWER',
    JSON.stringify({ pilotKg: '80', passengerKg: '', baggageKg: '', fuelL, tripL: '' }),
  );

it('says what is missing before it shows a number', async () => {
  render(<PerfScreen registration="D-EWER" />);
  expect(screen.getByRole('status')).toHaveTextContent('Reiseflughöhe eingeben');
  expect(screen.queryByRole('table')).toBeNull();
  await type(/Reiseflughöhe/, '4500');
  expect(screen.getByRole('status')).toHaveTextContent('Temperatur und QNH eingeben');
});

it('shows the pressure altitude and the cruise values by power setting', async () => {
  render(<PerfScreen registration="D-EWER" />);
  await enterFlight();
  expect(screen.getByText('Druckhöhe 4507 ft')).toBeInTheDocument();
  expect(cells('Reiseflug', '75 %')).toEqual(['2260', '24,3', '22,2', '120']);
  expect(within(table('Reiseflug')).queryByRole('row', { name: /^85 %/ })).toBeNull();
});

it('asks for the fuel before it shows endurance and range', async () => {
  render(<PerfScreen registration="D-EWER" />);
  await enterFlight();
  expect(screen.getByText('Kraftstoff an Bord eingeben')).toBeInTheDocument();
  await type(/Kraftstoff an Bord/, '109,6');
  const [time, range, plan, reserve] = cells('Flugdauer und Reichweite', '75 %');
  expect(time).toMatch(/^4:\d\d$/);
  expect(Number(range)).toBeGreaterThan(480);
  expect(Number(range)).toBeLessThan(537);
  expect(plan).toBe('22,2');
  expect(reserve).toBe('11,1');
});

it('starts with 30 minutes of reserve, which the pilot can change', async () => {
  render(<PerfScreen registration="D-EWER" />);
  await enterFlight();
  await type(/Kraftstoff an Bord/, '60');
  expect(box(/Reserve/)).toHaveValue('30');
  await userEvent.clear(box(/Reserve/));
  await type(/Reserve/, '45');
  expect(cells('Flugdauer und Reichweite', '75 %')[3]).toBe('16,7');
  await userEvent.clear(box(/Reserve/));
  await type(/Reserve/, '10');
  expect(screen.getByText(/weniger als im Flughandbuch/)).toBeInTheDocument();
});

it('takes the fuel over from M&B on opening and follows a later change', () => {
  saveLoading('80');
  const first = render(<PerfScreen registration="D-EWER" />);
  expect(box(/Kraftstoff an Bord/)).toHaveValue('80');
  first.unmount();
  saveLoading('60');
  render(<PerfScreen registration="D-EWER" />);
  expect(box(/Kraftstoff an Bord/)).toHaveValue('60');
});
it('keeps fuel typed by the pilot and says that M&B differs', async () => {
  saveLoading('80');
  const first = render(<PerfScreen registration="D-EWER" />);
  await userEvent.clear(box(/Kraftstoff an Bord/));
  await type(/Kraftstoff an Bord/, '70');
  first.unmount();
  saveLoading('60');
  render(<PerfScreen registration="D-EWER" />);
  expect(box(/Kraftstoff an Bord/)).toHaveValue('70');
  expect(screen.getByText('M&B hat sich geändert')).toBeInTheDocument();
});

it('says so when M&B has no fuel yet', async () => {
  render(<PerfScreen registration="D-EWER" />);
  await userEvent.click(screen.getByRole('button', { name: 'Kraftstoff aus M&B und Wetter neu übernehmen' }));
  expect(screen.getByText('In M&B ist noch kein Kraftstoff eingegeben')).toBeInTheDocument();
});

it('refuses more fuel than the tanks hold and fuel that does not cover the reserve', async () => {
  render(<PerfScreen registration="D-EQRS" />);
  await enterFlight();
  await type(/Kraftstoff an Bord/, '109');
  expect(screen.getByText('Wert prüfen: Kraftstoff an Bord (l)')).toBeInTheDocument();
  await userEvent.clear(box(/Kraftstoff an Bord/));
  await type(/Kraftstoff an Bord/, '10');
  expect(cells('Flugdauer und Reichweite', '75 %')).toEqual(['Kraftstoff reicht nicht']);
});

it('shows climb and descent from the departure elevation', async () => {
  render(<PerfScreen registration="D-EWER" />);
  expect(box(/Platzhöhe/)).toHaveValue('760');
  await enterFlight();
  expect(cells('Steig- und Sinkflug', 'Steigflug')).toEqual([
    expect.stringMatching(/^\d+$/),
    '3,9',
    expect.any(String),
  ]);
  expect(row('Steig- und Sinkflug', 'Sinkflug')).toBeInTheDocument();
});

it('marks the settings the A211i flies without ECO mode and names the pages', async () => {
  render(<PerfScreen registration="D-EQRS" />);
  await enterFlight('6000', '3');
  expect(row('Reiseflug', '75 %')).toHaveTextContent('*');
  expect(row('Reiseflug', '55 %')).not.toHaveTextContent('*');
  expect(screen.getByText(/ohne ECO-Modus/)).toBeInTheDocument();
  expect(screen.getByText(/POH AT01-300A.*Seiten 5-9, 5-10, 5-11, 5-12, 5-14/)).toBeInTheDocument();
});

it('writes the tank size and the climb speeds the German way', async () => {
  render(<PerfScreen registration="D-EWER" />);
  expect(screen.getByText(/höchstens 109,6 l/)).toBeInTheDocument();
  await enterFlight();
  expect(screen.getByText(/65 KIAS bis 5000 ft, 63 KIAS bis 10000 ft/)).toBeInTheDocument();
});

it('forgets the entries on request', async () => {
  render(<PerfScreen registration="D-EWER" />);
  await enterFlight();
  await userEvent.click(screen.getByRole('button', { name: 'Eingaben leeren' }));
  expect(box(/Reiseflughöhe/)).toHaveValue('');
  expect(box(/Reserve/)).toHaveValue('30');
});

const saveWeather = (groundC: number, qnh: number) =>
  localStorage.setItem(
    'efb.weather.v1',
    JSON.stringify({
      observedAt: '2026-12-19T09:00:00.000Z',
      fetchedAt: '2026-12-19T09:00:00.000Z',
      temperatureC: { value: groundC, station: 'x', distanceM: 1 },
      dewPointC: null,
      windDirectionDeg: null,
      windSpeedKt: null,
      gustKt: null,
      pressureMslHpa: { value: qnh, station: 'x', distanceM: 1 },
    }),
  );

it('takes QNH from the weather and estimates the temperature at cruise altitude', async () => {
  saveWeather(12, 1018.4);
  render(<PerfScreen registration="D-EWER" />);
  expect(box(/QNH/)).toHaveValue('1018');
  expect(box(/Temp/)).toHaveValue('');
  // 4760 ft above EDFZ at 760 ft: 4000 ft higher, 8 °C colder than on the ground.
  await type(/Reiseflughöhe/, '4760');
  expect(box(/Temp/)).toHaveValue('4');
  expect(screen.getByText(/Temperatur in der Höhe ist geschätzt/)).toBeInTheDocument();
});
it('keeps a temperature aloft typed by the pilot', async () => {
  saveWeather(12, 1018);
  render(<PerfScreen registration="D-EWER" />);
  await type(/Reiseflughöhe/, '4760');
  await userEvent.clear(box(/Temp/));
  await type(/Temp/, '-2');
  await userEvent.clear(box(/Reiseflughöhe/));
  await type(/Reiseflughöhe/, '6760');
  expect(box(/Temp/)).toHaveValue('-2');
});
