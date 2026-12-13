import { t } from '../i18n';
import { useCallback, useState } from 'react';
import { useDark } from '../preferences/useDark';
import { useOnRefresh } from '../refresh';
import { useOnReturn } from '../useOnReturn';
import { ZoomableImage } from '../ZoomableImage';

// Ready-made graphic from Yr, offered for embedding: https://developer.yr.no/doc/guides/available-widgets/
// 2-2874225 is Mainz. Their terms need the Referer header, so do not set a referrer policy.
const URL = 'https://www.yr.no/en/content/2-2874225/meteogram.svg';

// A new address every ten minutes, so that coming back to the app fetches a newer picture.
const SLOT_MS = 10 * 60_000;
const slot = () => Math.floor(Date.now() / SLOT_MS);

export function Meteogram() {
  const dark = useDark();
  const [upd, setUpd] = useState(slot);
  const [failed, setFailed] = useState(false);
  const src = `${URL}?${dark ? 'mode=dark&' : ''}upd=${upd}`;

  // A failed picture is taken out of the page, so putting it back fetches it again.
  const reload = useCallback(() => {
    setUpd(slot());
    setFailed(false);
  }, []);
  useOnRefresh(reload);
  useOnReturn(reload);

  return (
    <section aria-label={t().meteogram.title} className="meteogram">
      <h2>{t().meteogram.title}</h2>
      {failed ? (
        <p role="status">{t().meteogram.failed}</p>
      ) : (
        <ZoomableImage key={src} src={src} alt={t().meteogram.alt} onError={() => setFailed(true)} />
      )}
      <p className="hint">{t().meteogram.hint}</p>
    </section>
  );
}
