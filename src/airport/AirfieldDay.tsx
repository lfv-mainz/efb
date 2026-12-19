import { useState } from 'react';
import { airport } from '../data';
import { t } from '../i18n';
import { clock, day } from '../i18n/format';
import { language } from '../i18n/language';
import { useNow } from '../useNow';
import { airfieldDay, AXIS, localMinutes, type Segment, type Span, type Status } from './dayPlan';

const HOUR_TICKS = [6, 8, 10, 12, 14, 16, 18, 20, 22];
const STATUSES: Status[] = ['staffed', 'fob', 'ppr', 'night'];

const percent = (minutes: number) => `${((minutes - AXIS.from) / (AXIS.to - AXIS.from)) * 100}%`;
const place = ({ from, to }: Span) => ({ left: percent(from), width: `calc(${percent(to)} - ${percent(from)})` });
const hhmm = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60].map((part) => String(part).padStart(2, '0')).join(':');
const span = ({ from, to }: Span) => `${hhmm(from)}–${hhmm(to)}`;
const DAY = 24 * 60;
// Local time is UTC + 1 h in winter, + 2 h in summer.
const toUtc = ({ from, to }: Span, offset: number) => ({
  from: (from - offset + DAY) % DAY,
  to: (to - offset + DAY) % DAY,
});
const duration = (minutes: number) => {
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
};

/** One part of the day in words: times in LT and UTC, how far off it is, and what it means. */
function Detail({ segment, now, offset, closed }: { segment: Segment; now: number; offset: number; closed: boolean }) {
  const words = t().airport;
  const when =
    now >= segment.to
      ? words.past
      : now >= segment.from
        ? words.current(duration(segment.to - now))
        : words.upcoming(duration(segment.from - now));
  return (
    <div className="day-detail" aria-live="polite">
      <p>
        <strong>
          {span(segment)} LT · {words.status[segment.status]}
        </strong>{' '}
        ({words.spanUtc(span(toUtc(segment, offset)))}, {when})
      </p>
      <p>{closed && segment.status === 'ppr' ? words.closedExplain : words.explain[segment.status]}</p>
    </div>
  );
}

/** Today at the airfield as a bar over the hours, worked out on the device. */
export function AirfieldDay() {
  const now = new Date(useNow(60_000));
  const today = airfieldDay(now, airport.hours);
  const minute = localMinutes(now);
  const offset = today.season === 'summer' ? 120 : 60;
  const [picked, setPicked] = useState<number | null>(null);
  // Details only for a part that was tapped; tapping it again closes them.
  const shown = today.segments.find((segment) => segment.from === picked);
  const words = t().airport;
  const title = words.day(day(today.date));
  const spoken = [
    ...today.segments.map((segment) => `${span(segment)} ${words.status[segment.status]}`),
    ...(today.window ? [words.windowSpan(span(today.window))] : []),
  ].join(', ');
  const local = (date: Date) => clock(date, 'Europe/Berlin');
  return (
    <section className="day" aria-label={title}>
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
      <div className="day-bar" role="group" aria-label={words.bar(spoken)}>
        {today.segments.map((segment) => (
          <button
            key={segment.from}
            type="button"
            className={`day-${segment.status}`}
            style={place(segment)}
            aria-label={`${span(segment)} ${words.status[segment.status]}`}
            aria-pressed={segment === shown}
            onClick={() => setPicked(segment.from === picked ? null : segment.from)}
          />
        ))}
        {today.window && <span className="day-window" style={place(today.window)} />}
        {minute > AXIS.from && minute < AXIS.to && (
          <span className="day-now" style={{ left: percent(minute) }} title={words.now(hhmm(minute))} />
        )}
      </div>
      {shown && <Detail segment={shown} now={minute} offset={offset} closed={today.special === 'closed'} />}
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
