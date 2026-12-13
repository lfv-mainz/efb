import { PageTitle } from '../PageTitle';
import { t } from '../i18n';
import { useEffect } from 'react';
import { AircraftChips } from '../aircraft/AircraftChips';
import { profileFor, rememberAircraft, useAircraft } from '../aircraft/selection';
import { Calculator } from './Calculator';

export function MbScreen({ registration }: { registration?: string }) {
  const { listed, aircraft } = useAircraft(registration);

  useEffect(() => {
    if (registration) rememberAircraft(registration);
  }, [registration]);

  if (!aircraft) {
    return <p>{registration ? t().aircraft.notFound : t().aircraft.noneSelected}</p>;
  }
  const profile = profileFor(aircraft.registration);

  return (
    <>
      <PageTitle title={aircraft.registration} className="callsign">
        {aircraft.type}
      </PageTitle>
      <AircraftChips screen="mb" listed={listed} current={aircraft.registration} />
      {profile && aircraft.weighing ? (
        <Calculator
          key={aircraft.registration}
          registration={aircraft.registration}
          profile={profile}
          weighed={aircraft.weighing}
        />
      ) : (
        <p>{t().mb.unavailable}</p>
      )}
    </>
  );
}
