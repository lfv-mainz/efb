import { describe, expect, it } from 'vitest';
import { inServiceHours, sourceFor, toMetarFile } from './metar';

describe('inServiceHours (06:00 to 20:00 German time)', () => {
  it.each([
    ['2026-12-13T04:54:00Z', false], // 05:54 winter
    ['2026-12-13T04:58:00Z', true], // the 05:58 run, so data is there at 06:00
    ['2026-07-01T03:58:00Z', true], // 05:58 summer
    ['2026-07-01T03:28:00Z', false],
    ['2026-12-13T19:15:00Z', true], // 20:15, a delayed 19:58 run
    ['2026-12-13T19:18:00Z', false],
    ['2026-07-01T18:18:00Z', false], // 20:18 summer
  ])('%s -> %s', (time, expected) => expect(inServiceHours(new Date(time))).toBe(expected));
});

describe('toMetarFile', () => {
  const ids = ['ETOU', 'EDDF', 'EDFH'];
  const now = new Date('2026-12-13T12:00:00Z');
  const item = { icaoId: 'ETOU', obsTime: 1797161100, rawOb: 'METAR ETOU 131125Z 27006KT', name: 'x' };

  it('keeps station, raw text and observation time', () =>
    expect(toMetarFile([item], now, ids)).toEqual({
      fetchedAt: '2026-12-13T12:00:00.000Z',
      reports: [{ station: 'ETOU', raw: item.rawOb, observedAt: '2026-12-13T11:25:00.000Z' }],
    }));
  it('asks for all three stations and keeps a fixed order', () => {
    expect(sourceFor(ids)).toContain('ids=ETOU,EDDF,EDFH&');
    const all = ['EDFH', 'EDDF', 'ETOU'].map((icaoId) => ({ ...item, icaoId }));
    expect(toMetarFile(all, now, ids).reports.map((r) => r.station)).toEqual(['ETOU', 'EDDF', 'EDFH']);
  });
  it.each([[[]], [{}], [[{ icaoId: 'ETOU' }]]])('rejects %j so the old file stays', (json) =>
    expect(() => toMetarFile(json, now, ids)).toThrow(),
  );
});
