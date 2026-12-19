import { cruise, performance } from '../data';

export interface Flight {
  altitudeFt: string;
  qnhHpa: string;
  tempC: string;
  elevationFt: string;
  reserveMin: string;
}
export interface Tanks {
  fuelL: string;
  /** What M&B said when the fuel was taken over; empty if it never was. */
  fromMb: string;
}

// The elevation is that of the club's airfield, the reserve that of the manual.
export const NEW_FLIGHT: Flight = {
  altitudeFt: '',
  qnhHpa: '',
  tempC: '',
  elevationFt: String(performance.runways[0]!.elevationFt),
  reserveMin: String(cruise[0]!.fuel.reserveMin),
};
export const NO_TANKS: Tanks = { fuelL: '', fromMb: '' };

export const FLIGHT_KEY = 'efb.perf.flight.v1';
export const tanksKey = (registration: string, unitSuffix: string) => `efb.perf.tanks.v1.${registration}${unitSuffix}`;
