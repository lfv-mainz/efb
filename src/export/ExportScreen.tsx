import { allAircraft } from '../aircraft/selection';
import { t } from '../i18n';
import { hasSkydemon, isoDay, skydemonAircraft, skydemonFileName } from './skydemon';
import { Icon } from '../navigation/Icon';
import { PageTitle } from '../PageTitle';

// Built with every deploy: one sheet per aircraft, valid for three months.
const PACK = `${import.meta.env.BASE_URL}foreflight/lfv-mainz.zip`;

/** iPhone and iPad, also an iPad that says it is a Mac: only there does ForeFlight take the link. */
export const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Saves a file: through the share sheet where there is one (iPad: SkyDemon, Files, AirDrop), else as a download. */
export async function save(file: File): Promise<void> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      // Closing the share sheet is no failure.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** One SkyDemon profile per aircraft with a weighing, made on the device from the app's figures. */
function SkyDemon() {
  const words = t().export;
  const files = allAircraft.filter(hasSkydemon);
  const download = (aircraft: (typeof files)[number]) => {
    const now = new Date();
    const xml = skydemonAircraft(aircraft, now)!;
    void save(new File([xml], skydemonFileName(aircraft.registration, now), { type: 'application/xml' }));
  };
  return (
    <section>
      <h2>SkyDemon</h2>
      <p>{words.skydemonWhat}</p>
      <div className="buttons">
        {files.map((aircraft) => (
          <button
            type="button"
            key={aircraft.registration}
            className="action tile"
            onClick={() => download(aircraft)}
            aria-label={words.skydemonFile(aircraft.registration, aircraft.type)}
          >
            <Icon name="download" />
            <span>{aircraft.registration}</span>
          </button>
        ))}
      </div>
      <p className="hint">{words.skydemonHint}</p>
    </section>
  );
}

/** The aircraft sheets for other apps: the ForeFlight content pack and SkyDemon profiles. */
export function ExportScreen() {
  const words = t().export;
  const zip = new URL(PACK, window.location.href).href;
  return (
    <>
      <PageTitle title={t().nav.export}>{t().pageLine.export}</PageTitle>
      <section>
        <h2>ForeFlight</h2>
        <p>{words.foreflightWhat}</p>
        <div className="buttons stacked">
          {isAppleMobile() && (
            <a className="action wide" href={`https://foreflight.com/content?downloadURL=${zip}`}>
              <Icon name="download" />
              {words.foreflight}
            </a>
          )}
          <a
            className="action wide"
            href={zip}
            download
            // The day of the download, set when it happens.
            onClick={(event) => {
              event.currentTarget.download = `LFV-Mainz-ForeFlight ${isoDay(new Date())}.zip`;
            }}
          >
            <Icon name="folder" />
            {words.zip}
          </a>
        </div>
        <p className="hint">{words.foreflightHint}</p>
      </section>
      <SkyDemon />
    </>
  );
}
