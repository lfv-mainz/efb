import { t } from '../i18n';
import { useState } from 'react';
import { ZoomableImage } from '../ZoomableImage';

// Ready-made graphic from Yr, offered for embedding: https://developer.yr.no/doc/guides/available-widgets/
// 2-2874225 is Mainz. Their terms need the Referer header, so do not set a referrer policy.
const URL = 'https://www.yr.no/en/content/2-2874225/meteogram.svg';

export function Meteogram() {
  const [failed, setFailed] = useState(false);

  return (
    <section aria-label={t().meteogram.title} className="meteogram">
      <h2>{t().meteogram.title}</h2>
      {failed ? (
        <p role="status">{t().meteogram.failed}</p>
      ) : (
        <ZoomableImage src={URL} alt={t().meteogram.alt} onError={() => setFailed(true)} />
      )}
      <p className="hint">{t().meteogram.hint}</p>
    </section>
  );
}
