import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { parseLoading } from './loading-schema';

const data = parseLoading(parse(readFileSync('data/loading.yaml', 'utf8')));
const of = (registration: string) => data.find((p) => p.registrations.includes(registration));

describe('data/loading.yaml', () => {
  it('covers the aircraft whose documents are complete', () =>
    expect(data.flatMap((p) => p.registrations).toSorted()).toEqual(
      ['D-ELHW', 'D-EQBK', 'D-EQRS', 'D-ETIK', 'D-EUKS', 'D-EUMZ', 'D-EUPS', 'D-EWER', 'D-EZHS', 'D-MMZG', 'D-MMZH'],
    ));
  it('gives the A211i its smaller usable fuel', () => {
    expect(of('D-EZHS')?.usableFuelL).toBe(97);
    expect(of('D-EUKS')?.usableFuelL).toBe(109.6);
  });
  it('rejects an aircraft listed twice and reversed limits', () => {
    expect(() => parseLoading([data[0], data[0]])).toThrow('D-EWER');
    expect(() => parseLoading([{ ...data[0], cgAftM: 0.1 }])).toThrow();
  });
});
