import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { UpdateCheck } from './UpdateCheck';

const registered = (found: object | null, update = vi.fn(async () => {})) => {
  vi.stubGlobal('navigator', {
    onLine: true,
    // The page reads the language again when it redraws.
    languages: ['de-DE'],
    language: 'de-DE',
    serviceWorker: { getRegistration: async () => ({ update, installing: null, waiting: found }) },
  });
  return update;
};
const press = async () => userEvent.setup().click(screen.getByRole('button', { name: 'Nach Updates suchen' }));
afterEach(() => vi.unstubAllGlobals());

it('looks for a new version and says when there is none', async () => {
  render(<UpdateCheck />);
  const update = registered(null);
  await press();
  expect(update).toHaveBeenCalledOnce();
  expect(await screen.findByRole('status')).toHaveTextContent('Die App ist aktuell');
});
it('points to the button at the top when a new version was found', async () => {
  render(<UpdateCheck />);
  registered({});
  await press();
  expect(await screen.findByRole('status')).toHaveTextContent('Neue Version gefunden');
});
it('says when it could not look', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(<UpdateCheck />);
  registered(
    null,
    vi.fn(async () => {
      throw new Error('offline');
    }),
  );
  await press();
  expect(await screen.findByRole('status')).toHaveTextContent('Keine Verbindung');
});
