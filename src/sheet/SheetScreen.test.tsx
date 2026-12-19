import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fleet } from '../data';
import { profileFor } from '../aircraft/selection';
import { calculate } from '../mb/calc';
import { toLoading } from '../mb/toLoading';
import { EMPTY } from '../mb/savedInputs';
import { writeStored } from '../storage';
import { CONDITIONS_KEY, massesKey, NO_MASSES, START } from '../tl/saved';
import { FLIGHT_KEY, NEW_FLIGHT, tanksKey } from '../perf/saved';
import { loadSheet } from './loadSheet';
import { SheetScreen } from './SheetScreen';

const REG = 'D-EUKS';
const aircraft = fleet.find((a) => a.registration === REG)!;
const profile = profileFor(REG)!;
const loading = { ...EMPTY, pilotKg: '80', passengerKg: '75', baggageKg: '10', fuelL: '80', taxiL: '2', tripL: '40' };
const enterMb = () => writeStored(`efb.mb.loading.v1.${REG}`, loading);

describe('loadSheet', () => {
  it('needs a pilot', () => {
    expect(loadSheet(REG, profile, aircraft.weighing!)).toBeNull();
  });
  it('lists stations that add up to the totals of the M&B page', () => {
    enterMb();
    const sheet = loadSheet(REG, profile, aircraft.weighing!)!;
    const result = calculate(profile, aircraft.weighing!, toLoading(loading));
    const totals = sheet.lines.filter((l) => l.total);
    expect(totals.map((l) => l.massKg)).toEqual([result.zeroFuel.massKg, result.takeoff.massKg, result.landing.massKg]);
    // Every line up to a total sums to it, in mass and in moment.
    let mass = 0;
    let moment = 0;
    for (const line of sheet.lines) {
      if (line.total) {
        expect(mass).toBeCloseTo(line.massKg, 6);
        expect(moment).toBeCloseTo(line.massKg * line.armM, 6);
      } else {
        mass += line.massKg;
        moment += line.massKg * line.armM;
      }
    }
    // The trip is burnt: negative mass at the fuel arm.
    const trip = sheet.lines.find((l) => l.name.startsWith('Verbrauch'))!;
    expect(trip.massKg).toBeLessThan(0);
    expect(trip.armM).toBeCloseTo(profile.fuelArmM, 6);
  });
});

describe('SheetScreen', () => {
  it('says that M&B is still empty', () => {
    render(<SheetScreen registration={REG} />);
    // In the overview and in the M&B section.
    expect(screen.getAllByText(/noch keine Beladung/)).toHaveLength(2);
  });
  it('shows the load sheet, the verdict and the distances', () => {
    enterMb();
    writeStored(massesKey(REG), { ...NO_MASSES, takeoffKg: '663', landingKg: '635', fromMb: '663/635' });
    writeStored(CONDITIONS_KEY, { ...START, windKt: '0', tempC: '15', qnhHpa: '1013' });
    render(<SheetScreen registration={REG} />);
    const table = screen.getAllByRole('table')[0]!;
    expect(within(table).getByRole('rowheader', { name: 'Leermasse' })).toBeInTheDocument();
    expect(screen.getByText(/Innerhalb der Grenzen/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /^Start und Landung/ })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /^Start × 1,33/ })).toHaveTextContent('✓');
  });
  it('numbers its pages and dates every one of them', () => {
    enterMb();
    render(<SheetScreen registration={REG} />);
    const lines = [...document.querySelectorAll('.page-line')].map((line) => line.textContent);
    expect(lines).toHaveLength(4);
    expect(lines[0]).toMatch(
      /^D-EUKS · Erstellt \d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} LT \(\d{2}:\d{2} UTC\) · Seite 1 \/ 4$/,
    );
    expect(lines[3]).toMatch(/Seite 4 \/ 4$/);
  });
  it('warns when take-off and landing used other masses than M&B now gives', () => {
    enterMb();
    writeStored(massesKey(REG), { ...NO_MASSES, takeoffKg: '600', landingKg: '590', fromMb: '600/590' });
    render(<SheetScreen registration={REG} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Massen weichen von M&B ab');
  });
  it('prints with the callsign as the file name', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<SheetScreen registration={REG} />);
    let title = '';
    print.mockImplementation(() => (title = document.title));
    screen.getByRole('button', { name: 'Als PDF sichern oder drucken' }).click();
    expect(print).toHaveBeenCalled();
    expect(title).toMatch(/^D-EUKS \d{4}-\d{2}-\d{2} \d{4}$/);
  });
  const overview = () => screen.getByRole('status', { name: 'Auf einen Blick' });
  const planned = () => {
    enterMb();
    writeStored(massesKey(REG), { ...NO_MASSES, takeoffKg: '748', landingKg: '719', fromMb: '748/719' });
    writeStored(CONDITIONS_KEY, { ...START, windKt: '0', tempC: '15', qnhHpa: '1013' });
    writeStored(FLIGHT_KEY, { ...NEW_FLIGHT, altitudeFt: '4500', qnhHpa: '1013', tempC: '5' });
    writeStored(tanksKey(REG, ''), { fuelL: '80', fromMb: '80' });
  };
  it('says in one line that everything is within the limits', () => {
    planned();
    render(<SheetScreen registration={REG} />);
    expect(overview()).toHaveTextContent(/^✓ Alles innerhalb der berechneten Grenzen\.$/);
    expect(overview()).toHaveClass('good');
  });
  it('otherwise says only what is missing, by section', () => {
    render(<SheetScreen registration={REG} />);
    expect(overview()).toHaveClass('warn');
    expect(overview()).toHaveTextContent('Masse und Schwerpunkt! In M&B ist noch keine Beladung');
    expect(overview()).not.toHaveTextContent('Alles innerhalb');
  });
  it('and what is outside the limits', () => {
    planned();
    writeStored(`efb.mb.loading.v1.${REG}`, { ...loading, baggageKg: '60' });
    render(<SheetScreen registration={REG} />);
    expect(overview()).toHaveClass('bad');
    expect(overview()).toHaveTextContent('Masse und Schwerpunkt✗ Gepäck über 40 kg');
    expect(overview()).not.toHaveTextContent('Reiseflug und Kraftstoff');
  });
  it('has the sections in the order of the tabs', () => {
    planned();
    render(<SheetScreen registration={REG} />);
    const titles = [...document.querySelectorAll('.sheet-part > h2')].map((h) => h.firstChild!.textContent);
    expect(titles).toEqual(['Masse und Schwerpunkt', 'Start und Landung', 'Reiseflug und Kraftstoff']);
  });
  it('clears the whole flight after asking', () => {
    planned();
    const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<SheetScreen registration={REG} />);
    const trash = screen.getByRole('button', { name: 'Alle Eingaben dieses Flugs löschen' });
    fireEvent.click(trash);
    expect(localStorage.getItem(`efb.mb.loading.v1.${REG}`)).not.toBeNull();
    fireEvent.click(trash);
    expect(ask).toHaveBeenCalledWith('Alle Eingaben für D-EUKS löschen: M&B, Start/Landung und Reiseflug?');
    for (const key of [`efb.mb.loading.v1.${REG}`, massesKey(REG), CONDITIONS_KEY, FLIGHT_KEY, tanksKey(REG, '')]) {
      expect(localStorage.getItem(key)).toBeNull();
    }
    expect(screen.getAllByText(/noch keine Beladung/)).toHaveLength(2);
  });
});
