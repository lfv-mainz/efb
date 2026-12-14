// The generated files, typed. scripts/build-data.ts has checked them before every build and test run;
// the JSON import only loses the tuple and literal types, hence the casts.
import type { Aircraft } from '../scripts/aircraft-schema';
import type { Cruise } from '../scripts/cruise-schema';
import type { DistanceEntry } from '../scripts/distances-schema';
import type { LoadingProfile } from '../scripts/loading-schema';
import type { Airport, Contacts } from '../scripts/pages-schema';
import type { Performance } from '../scripts/performance-schema';
import type { SpeedSheet } from '../scripts/speeds-schema';
import type { Simple } from '../scripts/tables-schema';
import aircraft from './generated/aircraft.json';
import airportData from './generated/airport.json';
import contactsData from './generated/contacts.json';
import cruiseData from './generated/cruise.json';
import cruiseTableData from './generated/cruise-tables.json';
import distanceData from './generated/distances.json';
import loading from './generated/loading.json';
import performanceData from './generated/performance.json';
import speedData from './generated/speeds.json';

export type { Aircraft };
export { default as places } from './generated/places.json';
export { default as stations } from './generated/stations.json';

export const fleet = aircraft as Aircraft[];
export const airport = airportData as Airport;
export const contacts = contactsData as Contacts;
export const loadingProfiles = loading as unknown as LoadingProfile[];
export const performance = performanceData as unknown as Performance;
export const cruise = cruiseData as unknown as Cruise[];
export const cruiseTables = cruiseTableData as unknown as Simple[];
export const distanceTables = distanceData as unknown as DistanceEntry[];
export const speedSheets = speedData as unknown as SpeedSheet[];
