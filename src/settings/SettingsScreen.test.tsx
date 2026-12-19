import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { fleet } from '../data';
import { MbScreen } from '../mb/MbScreen';
import { MetarSection } from '../metar/MetarSection';
import { SettingsScreen } from './SettingsScreen';

const box = (name: RegExp) => screen.getByRole('checkbox', { name });

it('has everything selected at first', () => {
  render(<SettingsScreen />);
  for (const checkbox of screen.getAllByRole('checkbox', { name: /D-|\([A-Z]{4}\)/ })) expect(checkbox).toBeChecked();
  expect(box(/D-EUKS/)).toBeVisible();
  expect(box(/EDFH/)).toBeVisible();
});
it('hides a deselected aircraft and station everywhere', async () => {
  const settings = render(<SettingsScreen />);
  await userEvent.click(box(/D-EUKS/));
  await userEvent.click(box(/EDFH/));
  settings.unmount();
  render(<MbScreen />);
  render(<MetarSection file={null} failed={false} time={new Date()} />);
  expect(screen.queryByRole('link', { name: /D-EUKS/ })).toBeNull();
  expect(screen.queryByRole('heading', { name: /EDFH/ })).toBeNull();
  expect(screen.getByRole('heading', { name: /EDDF/ })).toBeVisible();
});
const section = (name: string) => within(screen.getByRole('region', { name })).getAllByRole('listitem');
const planes = () => [...section('Motorflugzeuge'), ...section('Ultraleichtflugzeuge')];
const calls = (name: string) => section(name).map((li) => li.textContent!.slice(0, 6));

it('lists all planes with what the app can do for each', () => {
  render(<SettingsScreen />);
  expect(planes()).toHaveLength(fleet.length);
  const item = (call: string) => planes().find((li) => li.textContent!.startsWith(call))!;
  expect(within(item('D-EUKS')).getByText('M&B')).toHaveClass('flag');
  expect(within(item('D-EUKS')).getByText('Start/Ldg')).toHaveClass('flag');
  expect(within(item('D-EUKS')).getByText('Reiseflug')).toHaveClass('flag');
  expect(within(item('D-EUPS')).getByText('M&B')).toHaveClass('flag');
  expect(within(item('D-ETIK')).getByText('Start/Ldg')).toHaveClass('flag');
  expect(within(item('D-ETIK')).getByText('Reiseflug')).toHaveClass('flag');
  // The WT9 has no figures yet, but its page, so it can be hidden like the others.
  expect(item('D-MMZI').querySelector('.flag')).toBeNull();
  expect(item('D-MMZI')).toHaveTextContent('keine Daten');
  fireEvent.click(within(item('D-MMZI')).getByRole('checkbox'));
  expect(JSON.parse(localStorage.getItem('efb.hidden.v1')!)).toEqual(['D-MMZI']);
});
it('has a section for planes and one for microlights, each by callsign', () => {
  render(<SettingsScreen />);
  expect(calls('Ultraleichtflugzeuge')).toEqual(['D-MMZG', 'D-MMZH', 'D-MMZI']);
  expect(calls('Motorflugzeuge')).toHaveLength(9);
  expect(calls('Motorflugzeuge')).toEqual(calls('Motorflugzeuge').toSorted());
});
it('keeps what was deselected in one section when something is deselected in the other', async () => {
  render(<SettingsScreen />);
  await userEvent.click(box(/D-EUKS/));
  await userEvent.click(box(/D-MMZG/));
  expect(box(/D-EUKS/)).not.toBeChecked();
  expect(JSON.parse(localStorage.getItem('efb.hidden.v1')!)).toEqual(['D-EUKS', 'D-MMZG']);
});

it('names the pages in English on an English device', () => {
  Object.defineProperty(navigator, 'language', { get: () => 'en-GB', configurable: true });
  render(<SettingsScreen />);
  expect(screen.getAllByText('Cruise').length).toBeGreaterThan(0);
  expect(screen.queryByText('Leistung')).toBeNull();
  Object.defineProperty(navigator, 'language', { get: () => 'de-DE', configurable: true });
});

it('has the address lookup on, and lets the pilot switch it off and on', async () => {
  render(<SettingsScreen />);
  const consent = box(/OpenStreetMap/);
  expect(consent).toBeChecked();
  await userEvent.click(consent);
  expect(localStorage.getItem('efb.address.v1')).toBe('false');
  await userEvent.click(consent);
  expect(localStorage.getItem('efb.address.v1')).toBe('true');
});
