import { t } from '../i18n';
import { useEffect, useState } from 'react';
import { AircraftChips } from '../aircraft/AircraftChips';
import { AircraftTitle } from '../aircraft/AircraftTitle';
import { profileFor, rememberAircraft, useAircraft } from '../aircraft/selection';
import { Calculator } from './Calculator';

export function MbScreen({ registration }: { registration?: string }) {
  const { listed, aircraft } = useAircraft(registration);
  const [titleAction, setTitleAction] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (registration) rememberAircraft(registration);
  }, [registration]);

  if (!aircraft) {
    return <p>{registration ? t().aircraft.notFound : t().aircraft.noneSelected}</p>;
  }
  const profile = profileFor(aircraft.registration);

  return (
    <>
      <AircraftTitle aircraft={aircraft} actionRef={setTitleAction} />
      <AircraftChips screen="mb" listed={listed} current={aircraft.registration} />
      {profile && aircraft.weighing ? (
        <Calculator
          key={aircraft.registration}
          registration={aircraft.registration}
          profile={profile}
          weighed={aircraft.weighing}
          titleAction={titleAction}
        />
      ) : (
        <p>{t().mb.unavailable}</p>
      )}
    </>
  );
}
