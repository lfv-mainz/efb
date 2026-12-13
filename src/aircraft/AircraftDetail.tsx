import { ButtonLink } from '../ButtonLink';
import type { Aircraft } from './fleet';
import { Weighing } from './Weighing';

function Documents({ url }: { url: string | null }) {
  if (url === null) return <p>Noch kein Link hinterlegt</p>;
  const needsLogin = new URL(url).hostname === 'lfv-mainz.cloud';
  return (
    <>
      <div className="buttons">
        <ButtonLink href={url}>Unterlagen</ButtonLink>
      </div>
      <p className="hint">
        {needsLogin
          ? 'Anmeldung und Internetverbindung erforderlich'
          : 'Internetverbindung erforderlich'}
      </p>
    </>
  );
}

export function AircraftDetail({ aircraft }: { aircraft: Aircraft | undefined }) {
  if (!aircraft) return <p>Flugzeug nicht gefunden</p>;
  return (
    <>
      <h1 className="callsign">{aircraft.registration}</h1>
      <p>{aircraft.type}</p>
      {aircraft.pate && <p>Pate: {aircraft.pate}</p>}
      <Weighing weighing={aircraft.weighing} />
      <Documents url={aircraft.documentsUrl} />
      {aircraft.websiteUrl && (
        <div className="buttons">
          <ButtonLink href={aircraft.websiteUrl}>Seite und Dokumente auf edfz.de</ButtonLink>
        </div>
      )}
    </>
  );
}
