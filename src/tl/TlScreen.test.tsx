import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { TlScreen } from './TlScreen';

const box = (name: RegExp) => screen.getByRole('textbox', { name });
const type = (name: RegExp, value: string) => userEvent.type(box(name), value);
const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
// The last row of a manoeuvre is the one that counts.
const row = (name: string) => screen.getAllByRole('row', { name: new RegExp(`^${name}`) }).at(-1)!;
const enterConditions = async () => {
  await type(/Startmasse/, '720');
  await type(/Landemasse/, '660');
  await type(/Temp\./, '18');
  await type(/QNH/, '1013');
};
const saveLoading = (pilot: string) =>
  localStorage.setItem(
    'efb.mb.loading.v1.D-EUKS',
    JSON.stringify({ pilotKg: pilot, passengerKg: '', baggageKg: '5', fuelL: '80', tripL: '30' }),
  );

it('says what is missing before it shows a number', () => {
  render(<TlScreen registration="D-EUKS" />);
  expect(row('Start')).toHaveTextContent('Masse eingeben');
  expect(screen.getByRole('status')).toHaveTextContent('Temperatur und QNH eingeben');
});
const runway = (name: '07' | '25') => screen.getByRole('button', { name: `Piste ${name}` });

it('shows roll, distance and whether the runway is long enough', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  for (const name of ['Start', 'Landung']) {
    expect(row(name).textContent).toMatch(/\d{3} m.*\d{3} m.*✓/);
  }
  await userEvent.clear(box(/Temp\./));
  await type(/Temp\./, '40');
  await type(/Wind \(kt\)/, '6');
  await type(/Wind aus/, '250');
  await userEvent.click(runway('07'));
  await userEvent.click(screen.getByRole('checkbox', { name: /Graspiste/ }));
  await userEvent.click(screen.getByRole('checkbox', { name: /Nasse Piste/ }));
  expect(row('Landung')).toHaveTextContent('✗');
});
it('picks the runway with the headwind, 25 when there is no wind', async () => {
  render(<TlScreen registration="D-EUKS" />);
  expect(runway('25')).toHaveAttribute('aria-pressed', 'true');
  await type(/Wind \(kt\)/, '8');
  await type(/Wind aus/, '90');
  expect(runway('07')).toHaveAttribute('aria-pressed', 'true');
  expect(runway('25')).toHaveAttribute('aria-pressed', 'false');
});
it('keeps a tapped runway until the wind changes', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await userEvent.click(runway('07'));
  await type(/Temp\./, '10');
  expect(runway('07')).toHaveAttribute('aria-pressed', 'true');
  await type(/Wind aus/, '250');
  await type(/Wind \(kt\)/, '8');
  expect(runway('25')).toHaveAttribute('aria-pressed', 'true');
});
const other = () => screen.getByRole('button', { name: 'Andere Piste' });
const heading = () => screen.getByRole('textbox', { name: 'Richtung (°)' });

it('shows runway fields only for another airfield', async () => {
  render(<TlScreen registration="D-EUKS" />);
  expect(screen.queryByRole('combobox')).toBeNull();
  await userEvent.click(other());
  expect(heading()).toHaveValue('');
  expect(box(/Länge/)).toHaveValue('');
  expect(box(/Höhe/)).toHaveValue('');
});
it('asks for the other runway before it shows a number', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  await userEvent.click(other());
  expect(screen.getByRole('status')).toHaveTextContent('Richtung, Länge und Höhe der Piste eingeben');
  expect(row('Start')).not.toHaveTextContent('✓');
});
it('calculates with the other runway and keeps it when the wind changes', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  await userEvent.click(other());
  await userEvent.type(heading(), '90');
  await type(/Länge/, '300');
  await type(/Höhe/, '1200');
  await type(/Wind \(kt\)/, '8');
  await type(/Wind aus/, '90');
  expect(other()).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('status')).toHaveTextContent('Gegenwind 8 kt');
  expect(row('Start')).toHaveTextContent('✗');
});
it('asks for the wind direction instead of guessing', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  await type(/Wind \(kt\)/, '8');
  expect(screen.getByRole('status')).toHaveTextContent('Windrichtung eingeben');
  await type(/Wind aus/, '250');
  expect(screen.getByRole('status')).toHaveTextContent('Gegenwind 8 kt');
});
it('takes the masses over from M&B on opening and follows later changes', async () => {
  saveLoading('80');
  const first = render(<TlScreen registration="D-EUKS" />);
  expect(box(/Startmasse/)).toHaveValue('668');
  expect(box(/Landemasse/)).toHaveValue('646');
  expect(screen.queryByText('M&B hat sich geändert')).toBeNull();
  first.unmount();
  saveLoading('90');
  render(<TlScreen registration="D-EUKS" />);
  expect(box(/Startmasse/)).toHaveValue('678');
});
it('keeps masses typed by the pilot, says that M&B differs and links again on request', async () => {
  saveLoading('80');
  const first = render(<TlScreen registration="D-EUKS" />);
  await userEvent.clear(box(/Startmasse/));
  await type(/Startmasse/, '700');
  first.unmount();
  saveLoading('90');
  render(<TlScreen registration="D-EUKS" />);
  expect(box(/Startmasse/)).toHaveValue('700');
  expect(screen.getByText('M&B hat sich geändert')).toBeVisible();
  await click('Massen aus M&B und Wetter neu übernehmen');
  expect(box(/Startmasse/)).toHaveValue('678');
});
it('takes no masses from a loading M&B does not accept', () => {
  saveLoading('300');
  render(<TlScreen registration="D-EUKS" />);
  expect(box(/Startmasse/)).toHaveValue('');
  expect(screen.getByText(/Nicht übernommen – M&B meldet/)).toBeVisible();
});
it('says when M&B has nothing to hand over', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await click('Massen aus M&B und Wetter neu übernehmen');
  expect(screen.getByText('In M&B ist noch keine Beladung eingegeben')).toBeVisible();
});
it('takes over the last known weather when there is no network', async () => {
  const measure = (value: number) => ({ value, station: 'x', distanceM: 1 });
  localStorage.setItem(
    'efb.weather.v1',
    JSON.stringify({
      observedAt: '2020-01-01T12:00:00.000Z',
      fetchedAt: '2020-01-01T12:00:00.000Z',
      temperatureC: measure(-3.5),
      dewPointC: null,
      windDirectionDeg: measure(240),
      windSpeedKt: measure(9),
      gustKt: null,
      pressureMslHpa: measure(1021.4),
    }),
  );
  vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(<TlScreen registration="D-EUKS" />);
  await click('Massen aus M&B und Wetter neu übernehmen');
  expect(box(/Temp\./)).toHaveValue('-3');
  expect(box(/QNH/)).toHaveValue('1021');
  expect(box(/Wind aus/)).toHaveValue('240');
  expect(screen.getByRole('alert')).toHaveTextContent('Wetterwerte vom 01.01., 12:00 UTC – veraltet');
  vi.unstubAllGlobals();
});
it('keeps the entries on the device', async () => {
  const first = render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  first.unmount();
  render(<TlScreen registration="D-EUKS" />);
  expect(box(/Startmasse/)).toHaveValue('720');
  expect(box(/QNH/)).toHaveValue('1013');
});
it('warns that the weather is from Finthen when another airfield is chosen', async () => {
  render(<TlScreen registration="D-EUKS" />);
  const warning = () => screen.queryByText('„Wetter“ liefert die Werte von Mainz-Finthen');
  expect(warning()).toBeNull();
  await userEvent.click(other());
  expect(warning()).toBeVisible();
});
it('gives heights in feet with their reference', async () => {
  render(<TlScreen registration="D-EUKS" />);
  expect(screen.getByText(/EDFZ: 1000 m, 760 ft MSL/)).toBeInTheDocument();
  await userEvent.click(other());
  expect(box(/Höhe \(ft MSL\)/)).toBeVisible();
});
it('has one button in the top bar to take M&B and the weather again, beside the trash', () => {
  render(<TlScreen registration="D-EUKS" />);
  const refresh = screen.getByRole('button', { name: 'Massen aus M&B und Wetter neu übernehmen' });
  const trash = screen.getByRole('button', { name: 'Eingaben leeren' });
  expect(refresh.parentElement).toBe(trash.parentElement);
  expect(refresh.compareDocumentPosition(trash)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});
it('empties the page with the trash', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await type(/Startmasse/, '700');
  await userEvent.click(screen.getByRole('button', { name: 'Eingaben leeren' }));
  expect(box(/Startmasse/)).toHaveValue('');
});
it('counts a tailwind at 150 percent and says so', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  await userEvent.click(runway('25'));
  await type(/Wind \(kt\)/, '4');
  await type(/Wind aus/, '72');
  await userEvent.click(runway('25'));
  expect(screen.getByRole('status')).toHaveTextContent('Rückenwind 4 kt, mit 150 % gerechnet');
  const with4 = row('Start').textContent;
  await userEvent.clear(box(/Wind \(kt\)/));
  await type(/Wind \(kt\)/, '7');
  await userEvent.click(runway('25'));
  expect(row('Start')).toHaveTextContent('Rückenwind über 6 kt');
  expect(with4).toMatch(/\d{3} m/);
});
it('shows the speeds from the manual', () => {
  render(<TlScreen registration="D-EUKS" />);
  expect(screen.getByText('Abheben 50 / in 15 m 57 KIAS')).toBeVisible();
  expect(screen.getByText('Anflug 65 / Aufsetzen 45 KIAS')).toBeVisible();
});
it('shows how much runway is left, or missing', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  expect(screen.getByText(/^Start: \d{3} von 1000 m, Reserve \d{3} m$/)).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Andere Piste' }));
  await type(/Richtung \(/, '90');
  await type(/Länge/, '300');
  await type(/Höhe/, '760');
  expect(screen.getByText(/^Start: \d{3} von 300 m, es fehlen \d+ m$/)).toBeVisible();
});
it('shows the value from the graph and, on its own row, the value with the safety supplement', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  const metres = (name: string) =>
    [...screen.getByRole('row', { name: new RegExp(`^${name} \\d`) }).textContent!.matchAll(/(\d+) m/g)].map((m) =>
      Number(m[1]),
    );
  const plain = metres('Start');
  const safe = metres('Start × 1,33');
  expect(safe[1]! / plain[1]!).toBeCloseTo(1.33, 1);
  expect(screen.getByRole('row', { name: /^Landung × 1,43/ })).toHaveTextContent('✓');
  await userEvent.click(screen.getByRole('checkbox', { name: /Sicherheitszuschlag/ }));
  expect(screen.queryByRole('row', { name: /×/ })).toBeNull();
  expect(row('Start')).toHaveTextContent('✓');
});
it('warns when the crosswind, gusts included, is above what the manual has shown', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  await type(/Wind \(kt\)/, '12');
  await type(/Wind aus/, '342');
  await userEvent.click(runway('25'));
  expect(screen.queryByRole('alert')).toBeNull();
  await type(/Böen/, '18');
  expect(screen.getByRole('alert')).toHaveTextContent('Seitenwind 18 kt: mehr als die nachgewiesenen 15 kt');
});

it('dates typed weather values, and flags them when they are old, also after reopening', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date('2026-06-01T08:30:00Z') });
  const first = render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  expect(screen.getByText('Wetterwerte vom 01.06., 08:30 UTC')).toBeVisible();
  expect(screen.queryByRole('alert')).toBeNull();
  first.unmount();
  vi.setSystemTime(new Date('2026-06-02T09:00:00Z'));
  render(<TlScreen registration="D-EUKS" />);
  expect(screen.getByRole('alert')).toHaveTextContent('Wetterwerte vom 01.06., 08:30 UTC – veraltet');
  await click('Wetterwerte löschen');
  for (const name of [/Temp\./, /QNH/, /Wind \(kt\)/]) expect(box(name)).toHaveValue('');
  expect(box(/Startmasse/)).toHaveValue('720');
  expect(screen.queryByText(/Wetterwerte vom/)).toBeNull();
  vi.useRealTimers();
});

it('does not take over a loading that M&B rejects', async () => {
  localStorage.setItem(
    'efb.mb.loading.v1.D-EUKS',
    JSON.stringify({ pilotKg: '80', passengerKg: '', baggageKg: '', fuelL: '20', tripL: '30' }),
  );
  render(<TlScreen registration="D-EUKS" />);
  await click('Massen aus M&B und Wetter neu übernehmen');
  expect(box(/Startmasse/)).toHaveValue('');
  expect(screen.getByText(/Nicht übernommen.*Verbrauch größer als Kraftstoff/)).toBeVisible();
});

it.each([
  [/Wind \(kt\)/, '-10', 'Wind (kt)'],
  [/Wind aus/, '500', 'Wind aus (°)'],
  [/QNH/, '10130', 'QNH (hPa)'],
  [/Temp\./, '-500', 'Temp. (°C)'],
])('gives no distance for an impossible value in %s', async (field, value, label) => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  await type(/Wind aus/, '250');
  await userEvent.clear(box(field));
  await type(field, value);
  expect(screen.getByRole('status')).toHaveTextContent(`Wert prüfen: ${label}`);
  expect(row('Start').textContent).not.toMatch(/\d{3} m/);
});

it('gives no distance for a mass below the empty mass', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  await userEvent.clear(box(/Startmasse/));
  await type(/Startmasse/, '75');
  expect(row('Start')).toHaveTextContent('Masse unter der Leermasse');
});

it('counts gusts also without a mean wind', async () => {
  render(<TlScreen registration="D-EUKS" />);
  await enterConditions();
  await type(/Böen/, '30');
  expect(screen.getByRole('status')).toHaveTextContent('Windrichtung');
  await type(/Wind aus/, '340');
  expect(screen.getByRole('alert')).toHaveTextContent('30 kt');
});

it('names what the manual adds for humidity and contaminated runways', () => {
  render(<TlScreen registration="D-EUKS" />);
  expect(screen.getByText(/Luftfeuchtigkeit: Start bis \+10 %.*Schnee/)).toBeInTheDocument();
});

it('states the pressure altitude the distances are worked out for, with its source', async () => {
  render(<TlScreen registration="D-EUKS" />);
  expect(screen.queryByText(/Druckhöhe/)).toBeNull();
  await type(/QNH/, '993');
  // 760 ft field elevation, 20 hPa below standard
  // The source stands beside it, in the same line.
  expect(screen.getByText(/Druckhöhe 1\d{3} ft/).parentElement).toHaveTextContent('Platz 760 ft MSL, QNH 993');
});

it('takes over the weather on opening, but not for another airfield', async () => {
  const measure = (value: number) => ({ value, station: 'x', distanceM: 1 });
  localStorage.setItem(
    'efb.weather.v1',
    JSON.stringify({
      observedAt: '2026-12-19T09:00:00.000Z',
      fetchedAt: '2026-12-19T09:00:00.000Z',
      temperatureC: measure(7),
      dewPointC: null,
      windDirectionDeg: measure(250),
      windSpeedKt: measure(8),
      gustKt: null,
      pressureMslHpa: measure(1015),
    }),
  );
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const first = render(<TlScreen registration="D-EUKS" />);
  expect(await screen.findByDisplayValue('1015')).toBe(box(/QNH/));
  expect(box(/Wind aus/)).toHaveValue('250');
  first.unmount();
  localStorage.setItem(
    'efb.tl.conditions.v4',
    JSON.stringify({
      ...JSON.parse(localStorage.getItem('efb.tl.conditions.v4')!),
      runway: 'other',
      qnhHpa: '',
      tempC: '',
      windKt: '',
      windDirectionDeg: '',
    }),
  );
  render(<TlScreen registration="D-EUKS" />);
  await new Promise((done) => setTimeout(done, 20));
  expect(box(/QNH/)).toHaveValue('');
});
