import { airport } from '../data';
import { t } from '../i18n';
import { clock, day } from '../i18n/format';
import { language } from '../i18n/language';
import { useNow } from '../useNow';
import { airfieldDay, AXIS, type Span, type Status } from './dayPlan';

const HOUR_TICKS = [6, 8, 10, 12, 14, 16, 18, 20, 22];
const STATUSES: Status[] = ['staffed', 'fob', 'ppr', 'night'];

const percent = (minutes: number) => `${((minutes - AXIS.from) / (AXIS.to - AXIS.from)) * 100}%`;
const place = ({ from, to }: Span) => ({ left: percent(from), width: `calc(${percent(to)} - ${percent(from)})` });
const hhmm = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60].map((part) => String(part).padStart(2, '0')).join(':');
const span = ({ from, to }: Span) => `${hhmm(from)}–${hhmm(to)}`;

/** Today at the airfield as a bar over the hours, worked out on the device. */
export function AirfieldDay() {
  const now = new Date(useNow(60_000));
  const today = airfieldDay(now, airport.hours);
  const words = t().airport;
  const title = words.day(day(today.date));
  const spoken = [
    ...today.segments.map((segment) => `${span(segment)} ${words.status[segment.status]}`),
    ...(today.window ? [words.windowSpan(span(today.window))] : []),
  ].join(', ');
  const local = (date: Date) => clock(date, 'Europe/Berlin');
  return (
    <section className="day" aria-label={title}>
      <h2>{title}</h2>
      {today.special && today.specialName && (
        <p className="day-special">
          {today.specialName[language()]}: {today.special === 'closed' ? words.closed : words.pprOnly}
        </p>
      )}
      <div className="day-hours" aria-hidden="true">
        {HOUR_TICKS.map((hour) => (
          <span key={hour} style={{ left: percent(hour * 60) }}>
            {hour}
          </span>
        ))}
      </div>
      <div className="day-bar" role="img" aria-label={spoken}>
        {today.segments.map((segment) => (
          <span key={segment.from} className={`day-${segment.status}`} style={place(segment)} />
        ))}
        {today.window && <span className="day-window" style={place(today.window)} />}
      </div>
      <ul className="day-legend">
        {STATUSES.map((status) => (
          <li key={status}>
            <span className={`day-${status}`} />
            {words.status[status]}
          </li>
        ))}
        {today.window && (
          <li>
            <span className="day-window" />
            {words.window}
          </li>
        )}
      </ul>
      <p className="hint">
        {words.seasons[today.season]} · {words.sun(local(today.sunrise), local(today.sunset), local(today.nightFrom))}
      </p>
    </section>
  );
}
