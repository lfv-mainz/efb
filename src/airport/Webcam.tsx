import { t } from '../i18n';
import { useState } from 'react';
import { useOnRefresh } from '../refresh';
import { useOnReturn } from '../useOnReturn';
import { ZoomableImage } from '../ZoomableImage';
import { Icon } from '../navigation/Icon';

const WEBCAM_URL = 'https://edfz.de/wp-content/uploads/2023/Kamera/current.jpg';
const currentTime = () => new Date();

export function Webcam({ now = currentTime }: { now?: () => Date }) {
  // The timestamp stops the browser from showing an old cached picture.
  const fresh = () => `${WEBCAM_URL}?upd=${now().getTime()}`;
  const [src, setSrc] = useState(fresh);
  const [failed, setFailed] = useState(false);

  const reload = () => {
    setFailed(false);
    setSrc(fresh());
  };
  useOnRefresh(reload);
  useOnReturn(reload);

  return (
    <section aria-label="Webcam">
      <h2>Webcam</h2>
      <div className="webcam-frame">
        {failed ? (
          <p role="status">{t().airport.webcamFailed}</p>
        ) : (
          <ZoomableImage
            key={src}
            className="webcam"
            src={src}
            alt={t().airport.webcamAlt}
            onError={() => setFailed(true)}
          />
        )}
        <button type="button" className="reload" onClick={reload} aria-label={t().airport.webcamReload}>
          <Icon name="reload" />
        </button>
      </div>
    </section>
  );
}
