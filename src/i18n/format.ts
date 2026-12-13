import { locale } from './language';

export const number = (value: number, options: Intl.NumberFormatOptions = { maximumFractionDigits: 1 }) =>
  new Intl.NumberFormat(locale(), { useGrouping: false, ...options }).format(value);

export const clock = (date: Date, timeZone: 'UTC' | 'Europe/Berlin') =>
  new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit', timeZone }).format(date);

export const day = (isoDate: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(isoDate));
