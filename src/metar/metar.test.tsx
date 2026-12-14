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
  it('shows the raw report without a separate time line', () => {
    render(<MetarSection file={file} failed={false} time={at('2026-12-13T11:55:00Z')} />);
    expect(screen.getByText(file.reports[0]!.raw)).toBeVisible();
    expect(screen.queryByText(/11:25 UTC|vor \d+ Minuten/)).toBeNull();
    expect(screen.queryByText('Veraltet')).toBeNull();
    expect(screen.getByText(/zwischen 06 und 20 Uhr/)).toBeVisible();
    const note = screen.getByText(/zwischen 06 und 20 Uhr/);
    const report = screen.getByText(file.reports[0]!.raw);
    expect(note.compareDocumentPosition(report)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.queryByText(/Nicht Finthen/)).toBeNull();
  });
  it('says in plain sight that a report older than an hour is outdated, and how old it is', () => {
    render(<MetarSection file={file} failed={false} time={at('2026-12-13T13:30:00Z')} />);
    const label = screen.getByText('Veraltet, vor 2 h 5 min');
    expect(label).toHaveClass('stale');
    expect(label).not.toHaveClass('sr-only');
    expect(screen.getByText(file.reports[0]!.raw).closest('code')).toHaveClass('outdated');
  });
  it('no longer shows a report older than three hours', () => {
    render(<MetarSection file={file} failed={false} time={at('2026-12-13T14:26:00Z')} />);
    expect(screen.queryByText(file.reports[0]!.raw)).toBeNull();
    expect(screen.getByText('Keine aktuelle METAR (letzte vor 3 h 1 min)')).toBeVisible();
  });
  it('says when there is none', () => {
    render(<MetarSection file={null} failed time={at('2026-12-13T12:00:00Z')} />);
    expect(screen.getByText('METAR derzeit nicht verfügbar.')).toBeVisible();
  });
});

describe('METAR station list', () => {
  const show = () => render(<MetarSection file={file} failed={false} time={at('2026-12-13T11:55:00Z')} />);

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

it('marks a current report with its flight category, but not an outdated one', () => {
  const report = {
    station: 'EDDF',
    raw: 'METAR EDDF 131220Z 25006KT 9999 BKN030 08/07 Q1013',
    observedAt: '2026-12-13T12:20:00Z',
  };
  const file = { fetchedAt: '2026-12-13T12:25:00Z', reports: [report] };
  const { unmount } = render(<MetarSection file={file} failed={false} time={new Date('2026-12-13T12:30:00Z')} />);
  expect(screen.getByText('MVFR')).toBeVisible();
  unmount();
  render(<MetarSection file={file} failed={false} time={new Date('2026-12-13T18:00:00Z')} />);
  expect(screen.queryByText('MVFR')).toBeNull();
});
