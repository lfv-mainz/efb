import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi, describe } from 'vitest';
import { MbScreen } from './MbScreen';
import { fleet, loadingProfiles as profiles } from '../data';
import { calculate } from './calc';
import { Envelope } from './Envelope';
import { EMPTY } from './savedInputs';
import { toLoading } from './toLoading';

describe('MbScreen', () => {
  const heading = () => screen.getByRole('heading', { level: 1 }).textContent;
  const chips = () => within(screen.getByRole('navigation', { name: 'Flugzeug' })).getAllByRole('link');
  const type = (label: RegExp, value: string) => userEvent.type(screen.getByRole('textbox', { name: label }), value);
  const status = () => screen.getByRole('status');

  it('offers only the aircraft it can calculate, in callsign order', () => {
    render(<MbScreen />);
    expect(chips().map((c) => c.textContent)).toEqual([
      'D-ELHW',
      'D-EQBK',
      'D-EQRS',
      'D-ETIK',
      'D-EUKS',
      'D-EUMZ',
      'D-EUPS',
      'D-EWER',
      'D-EZHS',
      'D-MMZG',
      'D-MMZH',
    ]);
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
    expect(screen.getByText(/Sitze in Mittelstellung/)).toBeInTheDocument();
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
    expect(screen.getByText('Leer').nextElementSibling).toHaveTextContent('526 kg · 0,461 m');
    expect(screen.getByText(/Wägung vom 23\.08\.2022/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Flugzeug' })).toBeNull();
    expect(screen.queryByText(/Pate:|Max\. Startmasse/)).toBeNull();
    expect(screen.queryByRole('link', { name: /Unterlagen|edfz\.de/ })).toBeNull();
  });
  it('puts the clear button beside the callsign', () => {
    render(<MbScreen registration="D-EUKS" />);
    const title = screen.getByRole('heading', { level: 1 }).parentElement!;
    expect(title).toContainElement(screen.getByRole('button', { name: 'Eingaben leeren' }));
  });

  it('asks for rear seats and wing tanks only where there are some', () => {
    const first = render(<MbScreen registration="D-EUPS" />);
    for (const name of [/Hinten links \(kg\)/, /Hinten rechts \(kg\)/, /Haupttank \(l\)/, /Flächentanks \(l\)/]) {
      expect(screen.getByRole('textbox', { name })).toBeVisible();
    }
    expect(screen.getByText(/Nur Kategorie Normal/)).toBeVisible();
    first.unmount();
    render(<MbScreen registration="D-EUKS" />);
    expect(screen.queryByRole('textbox', { name: /Hinten|Flächentanks/ })).toBeNull();
  });

  it('shows no warning about the empty weight for D-ETIK', () => {
    render(<MbScreen registration="D-ETIK" />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Leer').nextElementSibling).toHaveTextContent('689 kg · 2,146 m');
    expect(screen.getByText(/Wägung vom 15\.01\.2014/)).toBeInTheDocument();
  });

  it('treats the SR20 G6 weighing like any other', () => {
    render(<MbScreen registration="D-ELHW" />);
    expect(screen.getByText(/Wägung vom/)).toBeInTheDocument();
  });

  it('adds up the two rear passengers', async () => {
    render(<MbScreen registration="D-EUPS" />);
    await type(/Pilot \(kg\)/, '80');
    const zeroFuel = () => screen.getByText('Ohne Kraftstoff').nextElementSibling;
    await type(/Hinten links/, '70');
    await type(/Hinten rechts/, '60,5');
    expect(zeroFuel()).toHaveTextContent('863 kg');
  });
  it('rejects a negative rear weight even when the other seat makes up for it', async () => {
    render(<MbScreen registration="D-EUPS" />);
    await type(/Pilot \(kg\)/, '80');
    await type(/Hinten links/, '-20');
    await type(/Hinten rechts/, '90');
    expect(status()).toHaveTextContent('Zahlen');
  });
  it('keeps a rear weight saved when there was only one field for it', () => {
    localStorage.setItem(
      'efb.mb.loading.v1.D-EUPS',
      JSON.stringify({ pilotKg: '80', passengerKg: '', rearKg: '90', baggageKg: '', fuelL: '', tripL: '' }),
    );
    render(<MbScreen registration="D-EUPS" />);
    expect(screen.getByRole('textbox', { name: /Hinten links/ })).toHaveValue('90');
    expect(screen.getByRole('textbox', { name: /Hinten rechts/ })).toHaveValue('');
  });

  const massLabels = () =>
    [...document.querySelectorAll('svg.envelope g > text[text-anchor="end"]')].map((label) =>
      Number(label.textContent),
    );

  // The lower edge of the handbook's diagram where it has one, else just below the empty mass.
  it.each([
    ['D-ELHW', 950],
    ['D-EUMZ', 950],
    ['D-EWER', 550],
    ['D-EQBK', 550],
    ['D-EUKS', 550],
    ['D-EQRS', 550],
    ['D-EZHS', 550],
    ['D-EUPS', 650],
    ['D-ETIK', 650],
    ['D-MMZG', 300],
    ['D-MMZH', 300],
  ])('starts the %s load diagram at %i kg', (registration, from) => {
    render(<MbScreen registration={registration as string} />);
    expect(massLabels().slice(0, 2)).toEqual([from, (from as number) + 50]);
  });
  it('draws the maximum landing mass where it is below the take-off mass', () => {
    const g1 = render(<MbScreen registration="D-EUMZ" />);
    expect(document.querySelector('svg.envelope .landing-limit')).toHaveTextContent('Max. Landung 1315 kg');
    g1.unmount();
    render(<MbScreen registration="D-EUKS" />);
    expect(document.querySelector('svg.envelope .landing-limit')).toBeNull();
  });
});

describe('envelopeVerdict', () => {
  it('marks a landing over the maximum landing mass as outside', () => {
    const { weighing } = fleet.find((a) => a.registration === 'D-EUPS')!;
    const profile = profiles.find((p) => p.id === 'dr400')!;
    const loading = toLoading({
      ...EMPTY,
      pilotKg: '90',
      passengerKg: '90',
      rearLeftKg: '80',
      rearRightKg: '70',
      fuelL: '100',
    });
    const result = calculate(profile, weighing!, loading);
    const { container } = render(<Envelope profile={profile} weighed={weighing!} result={result} />);
    expect(container.querySelector('.mark.landung')).toHaveClass('outside');
  });
});

it.each([
  ['D-EUKS', '2'],
  ['D-ETIK', '4,2'],
  ['D-EUPS', '4'],
  ['D-ELHW', '1,5'],
  ['D-EUMZ', '1'],
  ['D-MMZH', '2'],
])('fills in the taxi fuel of %s', (registration, taxi) => {
  render(<MbScreen registration={registration} />);
  expect(screen.getByLabelText(/^Anlassen und Rollen/)).toHaveValue(taxi);
});
it('keeps a taxi fuel typed by the pilot, and fills it in again after clearing', async () => {
  const first = render(<MbScreen registration="D-EUKS" />);
  const field = () => screen.getByLabelText(/^Anlassen und Rollen/);
  await userEvent.clear(field());
  await userEvent.type(field(), '5');
  first.unmount();
  render(<MbScreen registration="D-EUKS" />);
  expect(field()).toHaveValue('5');
  await userEvent.click(screen.getByRole('button', { name: /leeren|löschen/i }));
  expect(field()).toHaveValue('2');
});
it('fills in the taxi fuel for a loading saved before there was the field', () => {
  const before = { pilotKg: '80', passengerKg: '', baggageKg: '', fuelL: '60', tripL: '' };
  localStorage.setItem('efb.mb.loading.v1.D-EUKS', JSON.stringify(before));
  render(<MbScreen registration="D-EUKS" />);
  expect(screen.getByLabelText(/^Anlassen und Rollen/)).toHaveValue('2');
});
