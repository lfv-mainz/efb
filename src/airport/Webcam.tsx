import { useState } from 'react';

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

  return (
    <section aria-label="Webcam">
      {failed ? (
        <p role="status">Webcam nicht erreichbar</p>
      ) : (
        <img
          key={src}
          className="webcam"
          src={src}
          alt="Webcam Flugplatz Mainz-Finthen"
          onError={() => setFailed(true)}
        />
      )}
      <p className="hint">Das Alter des Bildes kann die App nicht prüfen.</p>
      <button type="button" onClick={reload}>
        Webcam neu laden
      </button>
    </section>
  );
}
