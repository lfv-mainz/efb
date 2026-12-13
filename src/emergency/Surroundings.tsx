import data from '../generated/places.json';
import { t } from '../i18n';
import { number } from '../i18n/format';
import { nearest } from './nearby';

const KM_PER_NM = 1.852;
// Closer than this there is no useful direction.
const AT_KM = 0.3;

/** Where this is as said on the radio: distance and direction from the nearest airfield. */
export function fromAirfield(latitude: number, longitude: number): string {
  const words = t().emergency;
  const near = nearest({ latitude, longitude }, data);
  const name = near.icao ? `${near.name} (${near.icao})` : near.name;
  if (near.km < AT_KM) return words.at(name);
  return `${number(near.km / KM_PER_NM)} NM ${words.directions[near.direction]} ${name}`;
}
