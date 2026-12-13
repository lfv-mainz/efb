import type { Places } from '../../scripts/places-schema';

type Place = Places[number];
interface Position {
  latitude: number;
  longitude: number;
}
export type Near = Place & {
  km: number;
  /** Where the own position lies as seen from the place: 0 = north, then clockwise in eighths. */
  direction: number;
};

const EARTH_KM = 6371;
const rad = (deg: number) => (deg * Math.PI) / 180;

function relate(position: Position, place: Place): Near {
  const lat1 = rad(place.lat);
  const lat2 = rad(position.latitude);
  const dLat = lat2 - lat1;
  const dLon = rad(position.longitude - place.lon);
  const half = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const bearing = Math.atan2(
    Math.sin(dLon) * Math.cos(lat2),
    Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon),
  );
  const direction = ((Math.round(bearing / (Math.PI / 4)) % 8) + 8) % 8;
  return { ...place, km: 2 * EARTH_KM * Math.asin(Math.sqrt(half)), direction };
}

export function nearest(position: Position, places: Places): Near {
  return places.map((place) => relate(position, place)).reduce((best, p) => (p.km < best.km ? p : best));
}
