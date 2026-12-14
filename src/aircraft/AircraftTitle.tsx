import type { Ref } from 'react';
import { t } from '../i18n';
import { Icon } from '../navigation/Icon';
import { PageTitle } from '../PageTitle';
import { InTitleBar } from '../TitleBar';
import type { Aircraft } from '../data';

/** The callsign and type, with the way to what else is known about the aircraft. */
export function AircraftTitle({ aircraft, actionRef }: { aircraft: Aircraft; actionRef?: Ref<HTMLSpanElement> }) {
  const about = t().aircraft.about(aircraft.registration);
  return (
    <InTitleBar>
      <div className="aircraft-title">
        <PageTitle title={aircraft.registration} className="callsign">
          {aircraft.type}
        </PageTitle>
        <span className="title-action">
          <a className="about" href={`#/steckbrief/${aircraft.registration}`} aria-label={about} title={about}>
            <Icon name="aircraft" />
          </a>
          {actionRef && <span className="page-actions" ref={actionRef} />}
        </span>
      </div>
    </InTitleBar>
  );
}
