import { t } from '../i18n';
import { useEffect, useState } from 'react';
import { useOnReturn } from '../useOnReturn';
import { ZoomableImage } from '../ZoomableImage';
import { Icon } from '../navigation/Icon';

const WEBCAM_URL = 'https://edfz.de/wp-content/uploads/2023/Kamera/current.jpg';
const currentTime = () => new Date();
// The camera writes a new picture every few minutes; the page fetches it again every minute while shown.
const REFRESH_MS = 60_000;

export function Webcam({ now = currentTime }: { now?: () => Date }) {
  // The timestamp stops the browser from showing an old cached picture.
  const fresh = () => `${WEBCAM_URL}?upd=${now().getTime()}`;
  const [src, setSrc] = useState(fresh);
  const [failed, setFailed] = useState(false);

  const reload = () => {
    setFailed(false);
    setSrc(fresh());
  };
  useOnReturn(reload);
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === 'visible' && reload(), REFRESH_MS);
    return () => clearInterval(timer);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section aria-label="Webcam">
      <h2>Webcam</h2>
      <div className="webcam-frame">
        {failed ? (
          <p role="status">{t().airport.webcamFailed}</p>
        ) : (
          // Only the address changes, so that an enlarged view stays open with the newer picture.
          <ZoomableImage className="webcam" src={src} alt={t().airport.webcamAlt} onError={() => setFailed(true)} />
        )}
        <button type="button" className="reload" onClick={reload} aria-label={t().airport.webcamReload}>
          <Icon name="reload" />
        </button>
      </div>
    </section>
  );
}
