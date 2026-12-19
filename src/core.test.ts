import { expect, it, describe, vi } from 'vitest';
import { parseRoute } from './route';
import { readStored, writeStored } from './storage';

describe('route', () => {
  it.each([
    ['#/wetter', { screen: 'weather' }],
    ['#/mb', { screen: 'mb' }],
    ['#/mb/D-EUPS', { screen: 'mb', registration: 'D-EUPS' }],
    ['#/flugzeuge/D-EUPS', { screen: 'mb', registration: 'D-EUPS' }],
    ['#/flugplatz', { screen: 'airport' }],
    ['#/kontakte', { screen: 'contacts' }],
    ['#/einstellungen', { screen: 'settings' }],
    ['#/notfall', { screen: 'emergency' }],
    ['#/nonsense', { screen: 'weather' }],
    ['', { screen: 'weather' }],
  ])('parses %j', (hash, route) => expect(parseRoute(hash)).toEqual(route));

  it('knows the take-off and landing page', () => {
    expect(parseRoute('#/tl/D-EUKS')).toEqual({ screen: 'tl', registration: 'D-EUKS' });
    expect(parseRoute('#/tl')).toEqual({ screen: 'tl' });
  });

  it('knows the performance page', () => {
    expect(parseRoute('#/leistung/D-EUKS')).toEqual({ screen: 'perf', registration: 'D-EUKS' });
    expect(parseRoute('#/leistung')).toEqual({ screen: 'perf' });
    // The speeds became part of the aircraft page.
    expect(parseRoute('#/speeds/D-EUPS')).toEqual({ screen: 'aircraft', registration: 'D-EUPS' });
    expect(parseRoute('#/blatt')).toEqual({ screen: 'sheet' });
  });

  it('knows the export page', () => {
    expect(parseRoute('#/export')).toEqual({ screen: 'export' });
  });
});

describe('storage', () => {
  describe('storage', () => {
    it('returns what was written', () => {
      writeStored('k', { a: 1 });
      expect(readStored('k', (raw) => raw as { a: number })).toEqual({ a: 1 });
    });
    it('returns null for corrupt JSON', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      localStorage.setItem('k', '{oops');
      expect(readStored('k', () => 'x')).toBeNull();
    });
    it('does not throw when storage is unavailable', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('denied');
      });
      expect(() => writeStored('k', 1)).not.toThrow();
      expect(warn).toHaveBeenCalled();
    });
  });
});

it('reads the address of an aircraft page', () => {
  expect(parseRoute('#/steckbrief/D-EUPS')).toEqual({ screen: 'aircraft', registration: 'D-EUPS' });
});
