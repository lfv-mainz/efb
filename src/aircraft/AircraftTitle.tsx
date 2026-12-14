import { t } from '../i18n';
import { Icon } from '../navigation/Icon';
import { PageTitle } from '../PageTitle';
import type { Aircraft } from '../data';

/** The callsign and type, with the way to what else is known about the aircraft. */
export function AircraftTitle({ aircraft }: { aircraft: Aircraft }) {
  const about = t().aircraft.about(aircraft.registration);
  return (
    <div className="aircraft-title">
      <PageTitle title={aircraft.registration} className="callsign">
        {aircraft.type}
      </PageTitle>
      <a href={`#/steckbrief/${aircraft.registration}`} aria-label={about} title={about}>
        <Icon name="info" />
      </a>
    </div>
  );
}
