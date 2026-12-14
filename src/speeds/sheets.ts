import type { SpeedSheet } from '../../scripts/speeds-schema';
import { fleet } from '../aircraft/fleet';
import data from '../generated/speeds.json';

export const sheetFor = (registration: string) =>
  fleet.find((a) => a.registration === registration)?.withoutFigures
    ? undefined
    : (data as unknown as SpeedSheet[]).find((s) => s.registrations.includes(registration));
