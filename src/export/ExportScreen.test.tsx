import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ExportScreen } from './ExportScreen';

const zip = () => new URL('/foreflight/lfv-mainz.zip', window.location.href).href;
const pretend = (userAgent: string, maxTouchPoints = 0) => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
  Object.defineProperty(navigator, 'maxTouchPoints', { value: maxTouchPoints, configurable: true });
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('opens the content pack in ForeFlight on the iPad', () => {
  pretend('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', 5);
  render(<ExportScreen />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Export');
  expect(screen.getByRole('link', { name: 'In ForeFlight öffnen' })).toHaveAttribute(
    'href',
    `https://foreflight.com/content?downloadURL=${zip()}`,
  );
});

it('offers only the ZIP, with the day in its name, on a computer', () => {
  pretend('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15');
  vi.useFakeTimers({ now: new Date(2026, 11, 19, 10, 0), toFake: ['Date'] });
  render(<ExportScreen />);
  expect(screen.queryByRole('link', { name: 'In ForeFlight öffnen' })).toBeNull();
  const link = screen.getByRole('link', { name: 'Als ZIP herunterladen' });
  expect(link).toHaveAttribute('href', zip());
  link.addEventListener('click', (event) => event.preventDefault());
  fireEvent.click(link);
  expect(link).toHaveAttribute('download', 'LFV-Mainz-ForeFlight 2026-12-19.zip');
});

it('hands a dated SkyDemon profile to the share sheet', async () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 19, 10, 0), toFake: ['Date'] });
  const share = vi.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { canShare: () => true, share });
  render(<ExportScreen />);
  expect(screen.queryByRole('button', { name: /SkyDemon-Profil D-MMZI/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'SkyDemon-Profil D-EUKS, Aquila A211 GX' }));
  await waitFor(() => expect(share).toHaveBeenCalled());
  const file = (share.mock.calls[0]![0] as { files: File[] }).files[0]!;
  expect(file.name).toBe('D-EUKS 2026-12-19.aircraft');
  expect(await file.text()).toContain('Stand 19.12.2026');
  Object.assign(navigator, { canShare: undefined, share: undefined });
});

it('downloads the profile where there is no share sheet', () => {
  const objectUrl = vi.fn(() => 'blob:profile');
  Object.assign(URL, { createObjectURL: objectUrl, revokeObjectURL: vi.fn() });
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  render(<ExportScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'SkyDemon-Profil D-EUKS, Aquila A211 GX' }));
  expect(objectUrl).toHaveBeenCalled();
  expect(click).toHaveBeenCalled();
});
