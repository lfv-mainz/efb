import { describe, expect, it, vi } from 'vitest';
import { readStored, writeStored } from './storage';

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
