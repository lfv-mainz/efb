import { expect, it } from 'vitest';
import { parseRoute } from './route';

it.each([
  ['#/wetter', { screen: 'weather' }],
  ['#/flugzeuge', { screen: 'aircraft' }],
  ['#/flugzeuge/D-EUPS', { screen: 'detail', registration: 'D-EUPS' }],
  ['#/flugplatz', { screen: 'airport' }],
  ['#/kontakte', { screen: 'contacts' }],
  ['#/einstellungen', { screen: 'settings' }],
  ['#/nonsense', { screen: 'weather' }],
  ['', { screen: 'weather' }],
])('parses %j', (hash, route) => expect(parseRoute(hash)).toEqual(route));
