import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AircraftDetail } from './AircraftDetail';
import { AircraftList } from './AircraftList';
import { fleet } from './fleet';

const listed = () => screen.queryAllByRole('link').map((link) => link.getAttribute('href'));
const group = (name: string) => screen.getByRole('region', { name });

describe('AircraftList', () => {
  it('groups the fleet into motor and ultralight', () => {
    render(<AircraftList aircraft={fleet} />);
    expect(within(group('Motorflugzeuge')).getAllByRole('link')).toHaveLength(9);
    expect(within(group('Ultraleicht')).getAllByRole('link')).toHaveLength(3);
  });
  it('orders by callsign', () => {
    render(<AircraftList aircraft={fleet.toReversed()} />);
    expect(listed()).toEqual(fleet.map((a) => `#/flugzeuge/${a.registration}`).toSorted());
  });
  it('leaves out aircraft deselected in the settings', () => {
    localStorage.setItem('efb.hidden.v1', JSON.stringify(['D-EUPS']));
    render(<AircraftList aircraft={fleet} />);
    expect(listed()).toHaveLength(11);
    expect(listed()).not.toContain('#/flugzeuge/D-EUPS');
  });
  it('says when nothing is selected', () => {
    localStorage.setItem('efb.hidden.v1', JSON.stringify(fleet.map((a) => a.registration)));
    render(<AircraftList aircraft={fleet} />);
    expect(screen.getByText('Keine Flugzeuge ausgewählt')).toBeVisible();
  });
});

describe('AircraftDetail', () => {
  const base = { registration: 'D-EUPS', type: 'Robin DR 401', category: 'motor' as const, pate: 'Peter Schott', weighing: null, websiteUrl: null };
  const show = (documentsUrl: string | null) =>
    render(<AircraftDetail aircraft={{ ...base, documentsUrl }} />);

  it('links the documents in a new tab', () => {
    show('https://edfz.de/doc.pdf');
    const link = screen.getByRole('link', { name: 'Unterlagen' });
    expect(link).toHaveAttribute('href', 'https://edfz.de/doc.pdf');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('Internetverbindung erforderlich')).toBeVisible();
  });
  it('mentions the login for the club cloud', () => {
    show('https://lfv-mainz.cloud/f/1');
    expect(screen.getByText('Anmeldung und Internetverbindung erforderlich')).toBeVisible();
  });
  it('shows the weighing values with their date', () => {
    const weighing = { date: '2022-08-23', emptyMassKg: 525.9, armM: 0.461, maxTakeoffKg: 750 };
    render(<AircraftDetail aircraft={{ ...base, documentsUrl: null, weighing }} />);
    expect(screen.getByText('525,9 kg')).toBeVisible();
    expect(screen.getByText('0,461 m')).toBeVisible();
    expect(screen.getByText('750 kg')).toBeVisible();
    expect(screen.getByText(/Wägung vom 23\.08\.2022/)).toBeVisible();
  });
  it('says when there are no weighing values', () => {
    show(null);
    expect(screen.getByText('Noch keine Wägedaten hinterlegt')).toBeVisible();
  });
  it('offers the public page on edfz.de when there is one', () => {
    const websiteUrl = 'https://edfz.de/flugzeuge/d-eups-robin-dr-401/';
    render(<AircraftDetail aircraft={{ ...base, documentsUrl: null, websiteUrl }} />);
    expect(screen.getByRole('link', { name: 'Seite und Dokumente auf edfz.de' })).toHaveAttribute('href', websiteUrl);
  });
  it('names the Pate', () => {
    show(null);
    expect(screen.getByText('Pate: Peter Schott')).toBeVisible();
  });
  it('says when there is no link', () => {
    show(null);
    expect(screen.getByText('Noch kein Link hinterlegt')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Unterlagen' })).toBeNull();
  });
  it('says when the aircraft is unknown', () => {
    render(<AircraftDetail aircraft={undefined} />);
    expect(screen.getByText('Flugzeug nicht gefunden')).toBeVisible();
  });
});
