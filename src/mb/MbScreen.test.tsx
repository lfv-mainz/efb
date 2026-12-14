import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { MbScreen } from './MbScreen';

const heading = () => screen.getByRole('heading', { level: 1 }).textContent;
const chips = () => within(screen.getByRole('navigation', { name: 'Flugzeug' })).getAllByRole('link');
const type = (label: RegExp, value: string) => userEvent.type(screen.getByRole('textbox', { name: label }), value);
const status = () => screen.getByRole('status');

it('offers only the aircraft it can calculate, in callsign order', () => {
  render(<MbScreen />);
  expect(chips().map((c) => c.textContent)).toEqual(['D-ELHW', 'D-EQBK', 'D-EQRS', 'D-ETIK', 'D-EUKS', 'D-EUMZ', 'D-EUPS', 'D-EWER', 'D-EZHS', 'D-MMZG', 'D-MMZH']);
});
it('starts with an aircraft that can be calculated and remembers the last one', () => {
  const first = render(<MbScreen />);
  expect(heading()).toBe('D-ELHW');
  first.unmount();
  render(<MbScreen registration="D-EUKS" />).unmount();
  render(<MbScreen />);
  expect(heading()).toBe('D-EUKS');
});
it('gives a verdict only once a pilot weight is entered', async () => {
  render(<MbScreen registration="D-EUKS" />);
  expect(status()).toHaveTextContent('Pilotengewicht eingeben');
  await type(/Pilot \(kg\)/, '80');
  await type(/Kraftstoff \(l\)/, '60,5');
  expect(status()).toHaveTextContent('Innerhalb der Grenzen');
  await type(/Gepäck/, '60');
  expect(status()).toHaveTextContent('Gepäck über 40 kg');
});
const pilot = () => screen.getByRole('textbox', { name: /Pilot \(kg\)/ });

it('keeps the entered values for each aircraft separately', async () => {
  const first = render(<MbScreen registration="D-EUKS" />);
  await type(/Pilot \(kg\)/, '80');
  first.unmount();
  const other = render(<MbScreen registration="D-EQBK" />);
  expect(pilot()).toHaveValue('');
  other.unmount();
  render(<MbScreen registration="D-EUKS" />);
  expect(pilot()).toHaveValue('80');
});
it('clears them on request, also after a reload', async () => {
  const first = render(<MbScreen registration="D-EUKS" />);
  await type(/Pilot \(kg\)/, '80');
  await userEvent.click(screen.getByRole('button', { name: 'Eingaben leeren' }));
  expect(pilot()).toHaveValue('');
  first.unmount();
  render(<MbScreen registration="D-EUKS" />);
  expect(pilot()).toHaveValue('');
});
it('starts empty when the stored values are unusable', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  localStorage.setItem('efb.mb.loading.v1.D-EUKS', '{"pilotKg":80}');
  render(<MbScreen registration="D-EUKS" />);
  expect(pilot()).toHaveValue('');
});
it('does not ask for seat positions and says it assumes the middle', () => {
  render(<MbScreen registration="D-EUKS" />);
  expect(screen.queryByRole('radio')).toBeNull();
  expect(screen.getByText(/Sitze in Mittelstellung/)).toBeVisible();
});
it('says so for an aircraft it cannot calculate', () => {
  render(<MbScreen registration="D-MMZI" />);
  expect(screen.getByText('M&B noch nicht verfügbar')).toBeVisible();
  expect(screen.queryByText(/Pate:/)).toBeNull();
  expect(screen.queryByRole('textbox')).toBeNull();
});
it('follows the selection from the settings', () => {
  localStorage.setItem('efb.hidden.v1', JSON.stringify(['D-ELHW']));
  render(<MbScreen />);
  expect(chips().map((c) => c.textContent)).not.toContain('D-ELHW');
  expect(heading()).toBe('D-EQBK');
});
it('scrolls the picker to the current aircraft', () => {
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  render(<MbScreen registration="D-EZHS" />);
  expect(scroll).toHaveBeenCalledWith({ inline: 'center', block: 'nearest' });
  expect(scroll.mock.contexts[0]).toHaveTextContent('D-EZHS');
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
});
it('shows only mass and balance: the empty mass with its date, nothing else about the aircraft', () => {
  render(<MbScreen registration="D-EUKS" />);
  expect(screen.getByText('Leer').nextElementSibling).toHaveTextContent('525,9 kg · 0,461 m');
  expect(screen.getByText(/Wägung vom 23\.08\.2022/)).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Flugzeug' })).toBeNull();
  expect(screen.queryByText(/Pate:|Max\. Startmasse/)).toBeNull();
  expect(screen.queryByRole('link', { name: /Unterlagen|edfz\.de/ })).toBeNull();
});
it('puts the clear button into the button grid like all others', () => {
  render(<MbScreen registration="D-EUKS" />);
  expect(screen.getByRole('button', { name: 'Eingaben leeren' }).parentElement).toHaveClass('buttons');
});

it('asks for rear seats and wing tanks only where there are some', () => {
  const first = render(<MbScreen registration="D-EUPS" />);
  for (const name of [/Rücksitze \(kg\)/, /Haupttank \(l\)/, /Flächentanks \(l\)/]) {
    expect(screen.getByRole('textbox', { name })).toBeVisible();
  }
  expect(screen.getByText(/Nur Kategorie Normal/)).toBeVisible();
  first.unmount();
  render(<MbScreen registration="D-EUKS" />);
  expect(screen.queryByRole('textbox', { name: /Rücksitze|Flächentanks/ })).toBeNull();
});

it('warns where the empty weight is in doubt, before any result', () => {
  const pa28 = render(<MbScreen registration="D-ETIK" />);
  expect(screen.getByRole('alert')).toHaveTextContent('Leerschwerpunkt ungeklärt. Gerechnet mit den Radhebelarmen des Handbuchs');
  pa28.unmount();
  const g6 = render(<MbScreen registration="D-ELHW" />);
  expect(screen.getByRole('alert')).toHaveTextContent('kein Wägebericht');
  expect(screen.queryByText(/Wägung vom/)).toBeNull();
  g6.unmount();
  render(<MbScreen registration="D-EUKS" />);
  expect(screen.queryByRole('alert')).toBeNull();
});
