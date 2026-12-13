import { getTimes } from 'suncalc';

const EDFZ = { lat: 49.97, lon: 8.15 };
// The calendar date at the airfield, written as YYYY-MM-DD.
const dateInGermany = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });

export interface Daylight {
  sunrise: Date;
  sunset: Date;
  /** End of civil twilight: the legal start of the night. */
  duskEnd: Date;
}

export function daylight(now: Date): Daylight {
  const noon = new Date(`${dateInGermany.format(now)}T12:00:00Z`);
  const { sunrise, sunset, dusk } = getTimes(noon, EDFZ.lat, EDFZ.lon);
  // Only polar regions have days without these.
  return { sunrise: sunrise!, sunset: sunset!, duskEnd: dusk! };
}
