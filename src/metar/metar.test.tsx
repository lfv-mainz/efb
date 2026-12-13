import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fetchMetar, loadMetar } from './data';
import { MetarSection } from './MetarSection';

const file = {
  fetchedAt: '2026-12-13T12:00:00.000Z',
  reports: [{ station: 'ETOU', raw: 'METAR ETOU 131125Z 27006KT', observedAt: '2026-12-13T11:25:00.000Z' }],
};
const at = (iso: string) => new Date(iso);

describe('MetarSection', () => {
  it('shows the raw report with time and age', () => {
    render(<MetarSection file={file} failed={false} time={at('2026-12-13T11:55:00Z')} />);
    expect(screen.getByText(file.reports[0]!.raw)).toBeVisible();
    expect(screen.getByText(/13\.12\., 11:25 UTC, vor 30 Minuten/)).toBeVisible();
    expect(screen.queryByText('Veraltet')).toBeNull();
    expect(screen.getByText(/zwischen 06 und 20 Uhr/)).toBeVisible();
  });
  it('marks a report older than an hour', () => {
    render(<MetarSection file={file} failed={false} time={at('2026-12-13T12:26:00Z')} />);
    expect(screen.getByText('Veraltet')).toBeVisible();
  });
  it('says when there is none', () => {
    render(<MetarSection file={null} failed time={at('2026-12-13T12:00:00Z')} />);
    expect(screen.getByText('METAR derzeit nicht verfügbar.')).toBeVisible();
  });
});

describe('METAR station list', () => {
  const show = () =>
    render(<MetarSection file={file} failed={false} time={at('2026-12-13T11:55:00Z')} />);

  it('names every configured station above its report, without links', () => {
    show();
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Wiesbaden Army Airfield (ETOU)',
      'Frankfurt Main (EDDF)',
      'Frankfurt-Hahn (EDFH)',
      'Mannheim City (EDFM)',
    ]);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getAllByText('Kein METAR vorhanden')).toHaveLength(3);
  });
});

describe('metar data', () => {
  it('throws on HTTP errors', async () => {
    const failing = async () => new Response('', { status: 404 });
    await expect(fetchMetar(failing)).rejects.toThrow('404');
  });
  it('ignores stored data of the wrong shape', () => {
    localStorage.setItem('efb.metar.v1', '{"reports":1}');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(loadMetar()).toBeNull();
  });
});
