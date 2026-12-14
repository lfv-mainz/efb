import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { LightSignals } from './LightSignals';

// SERA Appendix 1, 3.1 (Regulation (EU) 923/2012).
it.each([
  ['Grün, dauernd', 'Landung frei', 'Start frei'],
  ['Rot, dauernd', 'Anderes Luftfahrzeug hat Vorflug, Platzrunde fortsetzen', 'Halt'],
  ['Grün, blinkend', 'Zur Landung zurückkehren *', 'Rollen frei'],
  ['Rot, blinkend', 'Nicht landen, Flugplatz unbenutzbar', 'Landefläche freimachen'],
  ['Weiß, blinkend', 'Hier landen und zum Vorfeld rollen *', 'Zurück zum Ausgangspunkt'],
  ['Rote Leuchtkugel', 'Trotz aller Freigaben jetzt nicht landen', '–'],
])('%s', (signal, inFlight, onGround) => {
  render(<LightSignals />);
  const row = screen.getByRole('rowheader', { name: signal, hidden: true }).closest('tr')!;
  expect(
    within(row)
      .getAllByRole('cell', { hidden: true })
      .map((cell) => cell.textContent),
  ).toEqual([inFlight, onGround]);
});
it('says how to acknowledge, by day and night, and where this comes from', () => {
  const { container } = render(<LightSignals />);
  for (const text of ['Querruder', 'Quer- und Endanflug', 'zweimal', 'Landescheinwerfer', 'SERA Anhang 1']) {
    expect(container).toHaveTextContent(text);
  }
});
it('rings only the lamps that flash, not the steady ones or the flare', () => {
  const { container } = render(<LightSignals />);
  expect([...container.querySelectorAll('.lamp.flashing')].map((l) => l.parentElement!.textContent)).toEqual([
    'Grün, blinkend',
    'Rot, blinkend',
    'Weiß, blinkend',
  ]);
});
