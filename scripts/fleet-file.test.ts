import { expect, it } from 'vitest';
import { splitFleet } from './fleet-file';

const sheet = { source: 'x' };
const file = (types: object, registrations: Record<string, string>) => ({
  aircraft: Object.entries(registrations).map(([registration, dataType]) => ({ registration, dataType })),
  chartAxes: { tempsC: [0, 10] },
  types,
});
const two = { 'D-MMZG': 'fuselage', 'D-MMZH': 'wing' };

it('lists figures that two types share once, under both names', () => {
  const parts = splitFleet(file({ fuselage: { speeds: sheet }, wing: { speeds: sheet } }, two), []);
  expect(parts.speeds).toEqual([{ dataTypes: ['fuselage', 'wing'], ...sheet }]);
});
it('keeps the name of each type with its figures, and the runways with the graphs', () => {
  const graphs = { takeoff: 1, landing: 2 };
  const parts = splitFleet(file({ fuselage: { loading: sheet, graphs } }, { 'D-MMZG': 'fuselage' }), ['07']);
  expect(parts.loading).toEqual([{ id: 'fuselage', ...sheet }]);
  expect(parts.performance).toEqual({
    tempsC: [0, 10],
    charts: [{ profiles: ['fuselage'], ...graphs }],
    runways: ['07'],
  });
});
it.each([
  [{ fuselage: { graphs: {}, distances: {} } }, { 'D-MMZG': 'fuselage' }, 'graphs or distances'],
  [{ fuselage: { cruise: {}, cruiseTable: {} } }, { 'D-MMZG': 'fuselage' }, 'cruise or cruiseTable'],
  [{ fuselage: { loadng: {} } }, { 'D-MMZG': 'fuselage' }, 'loadng'],
  [{ fuselage: {} }, two, 'wing'],
  [{ fuselage: {}, wing: {} }, { 'D-MMZG': 'fuselage' }, 'wing'],
])('rejects %j flown by %j', (types, registrations, message) =>
  expect(() => splitFleet(file(types, registrations), [])).toThrow(message),
);
