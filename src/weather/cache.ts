import { readStored, writeStored } from '../storage';
import { reportSchema, type WeatherReport } from './report';

const KEY = 'efb.weather.v1';

export const loadReport = (): WeatherReport | null =>
  readStored(KEY, (raw) => reportSchema.safeParse(raw).data ?? null);

export const saveReport = (report: WeatherReport): void => writeStored(KEY, report);
