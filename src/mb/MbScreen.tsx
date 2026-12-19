import { t } from '../i18n';
import { useState } from 'react';
import { PageTitle } from '../PageTitle';
import { profileFor, useAircraft } from '../aircraft/selection';
import { Calculator } from './Calculator';

export function MbScreen({ registration }: { registration?: string }) {
  const { aircraft } = useAircraft(registration);
  const [titleAction, setTitleAction] = useState<HTMLElement | null>(null);

  if (!aircraft) {
    return <p>{registration ? t().aircraft.notFound : t().aircraft.noneSelected}</p>;
  }
  const profile = profileFor(aircraft.registration);

  return (
    <>
      <PageTitle title={t().nav.mb} actionRef={setTitleAction}>
        {t().pageLine.mb}
      </PageTitle>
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
