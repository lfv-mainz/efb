import { expect, it } from 'vitest';
import { parseRoute } from './route';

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
  expect(parseRoute('#/speeds/D-EUPS')).toEqual({ screen: 'speeds', registration: 'D-EUPS' });
});
