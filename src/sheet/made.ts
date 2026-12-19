import { t } from '../i18n';
import { clock, day } from '../i18n/format';

/** When a printed sheet was made: the date, local time and UTC. */
export function madeText(now: number) {
  const made = new Date(now);
  return t().sheet.made(day(made.toISOString()), clock(made, 'Europe/Berlin'), clock(made, 'UTC'));
}
