import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { requestRefresh } from '../refresh';
import { Meteogram } from './Meteogram';

const URL = 'https://www.yr.no/en/content/2-2874225/meteogram.svg';
const image = () => screen.getByRole('img', { name: 'Meteogramm Mainz' });

it('shows the Yr meteogram for Mainz with its source', () => {
  render(<Meteogram />);
  expect(image().getAttribute('src')).toContain(`${URL}?upd=`);
  expect(screen.getByText(/MET Norway.*CC BY 4\.0/)).toBeVisible();
});
it('says so when the picture cannot be loaded', () => {
  render(<Meteogram />);
  fireEvent.error(image());
  expect(screen.getByRole('status')).toHaveTextContent('Meteogramm derzeit nicht verfügbar');
});
it('opens full screen without leaving the app', () => {
  render(<Meteogram />);
  fireEvent.click(screen.getByRole('button', { name: 'Meteogramm Mainz vergrößern' }));
  expect(screen.getByRole('dialog', { name: 'Meteogramm Mainz' })).toBeVisible();
  expect(screen.queryByRole('link')).toBeNull();
});

afterEach(() => {
  delete document.documentElement.dataset.theme;
  vi.useRealTimers();
});
it('tries again on refresh after a failure', () => {
  render(<Meteogram />);
  fireEvent.error(image());
  act(() => requestRefresh());
  expect(image()).toBeVisible();
});
it('tries again when the connection or the app comes back', () => {
  for (const [target, name] of [
    [window, 'online'],
    [document, 'visibilitychange'],
  ] as const) {
    const view = render(<Meteogram />);
    fireEvent.error(image());
    act(() => void target.dispatchEvent(new Event(name)));
    expect(image()).toBeVisible();
    view.unmount();
  }
});
it('asks for a newer picture when the app comes back later', () => {
  vi.useFakeTimers({ now: new Date('2026-06-01T08:00:00Z') });
  render(<Meteogram />);
  const first = image().getAttribute('src');
  vi.setSystemTime(new Date('2026-06-01T09:00:00Z'));
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
  expect(image().getAttribute('src')).not.toBe(first);
});
it('takes the dark picture in dark mode', () => {
  document.documentElement.dataset.theme = 'dark';
  render(<Meteogram />);
  expect(image().getAttribute('src')).toContain(`${URL}?mode=dark&upd=`);
});
