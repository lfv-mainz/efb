import type { SpeedSheet } from '../../scripts/speeds-schema';
import data from '../generated/speeds.json';

export const sheetFor = (registration: string) =>
  (data as unknown as SpeedSheet[]).find((s) => s.registrations.includes(registration));
