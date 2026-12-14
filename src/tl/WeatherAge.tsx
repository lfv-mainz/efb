import { t } from '../i18n';
import { clock } from '../i18n/format';
import { locale } from '../i18n/language';
import { isOld } from '../time';
import { useNow } from '../useNow';

const day = (date: Date) =>
  new Intl.DateTimeFormat(locale(), { day: '2-digit', month: '2-digit', timeZone: 'UTC' }).format(date);

/** Says when the weather values are from, loudly once they are old. */
export function WeatherAge({ asOf, onClear }: { asOf: string; onClear: () => void }) {
  const now = useNow(60_000);
  if (!asOf) return null;
  const words = t().tl;
  const at = new Date(asOf);
  const said = words.weatherAsOf(day(at), clock(at, 'UTC'));
  if (!isOld(asOf, new Date(now))) return <p className="hint">{said}</p>;
  return (
    <>
      <p className="notice" role="alert">{`${said} – ${words.weatherOld}`}</p>
      <div className="buttons stacked">
        <button type="button" className="action wide" onClick={onClear}>
          {words.clearWeather}
        </button>
      </div>
    </>
  );
}
