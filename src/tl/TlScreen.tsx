import { PageTitle } from '../PageTitle';
import { t } from '../i18n';
import { useEffect } from 'react';
import type { LoadingProfile } from '../../scripts/loading-schema';
import { AircraftChips } from '../aircraft/AircraftChips';
import type { Aircraft } from '../aircraft/fleet';
import { profileFor, rememberAircraft, useAircraft } from '../aircraft/selection';
import { ConditionFields } from './ConditionFields';
import { Distances } from './Distances';
import { evaluate } from './evaluate';
import { MassFields } from './MassFields';
import { Prefill } from './Prefill';
import { useSaved, type Conditions, type Masses } from './saved';

const NO_MASSES: Masses = { takeoffKg: '', landingKg: '', fromMb: '' };
const START: Conditions = {
  runway: '', otherHeadingDeg: '', otherLengthM: '', otherElevationFt: '', windDirectionDeg: '', windKt: '', gustKt: '', tempC: '', qnhHpa: '',
  grass: false, wet: false, safety: true, asOf: '',
};

function Planner({ aircraft, profile }: { aircraft: Aircraft; profile: LoadingProfile }) {
  const [masses, setMasses] = useSaved(`efb.tl.masses.v1.${aircraft.registration}`, NO_MASSES);
  const [conditions, setConditions] = useSaved('efb.tl.conditions.v4', START);

  return (
    <div className="columns">
      <div>
        <Prefill
          registration={aircraft.registration}
          profile={profile}
          weighed={aircraft.weighing}
          masses={masses}
          onMasses={setMasses}
          conditions={conditions}
          onConditions={setConditions}
        />
        <MassFields masses={masses} onChange={setMasses} />
        <ConditionFields conditions={conditions} onChange={setConditions} />
      </div>
      <div>
        <Distances evaluation={evaluate(profile.id, masses, conditions, aircraft.weighing?.emptyMassKg)} />
        <p className="hint">{t().tl.note}</p>
      </div>
    </div>
  );
}

export function TlScreen({ registration }: { registration?: string }) {
  const { listed, aircraft } = useAircraft(registration);

  useEffect(() => {
    if (registration) rememberAircraft(registration);
  }, [registration]);

  if (!aircraft) {
    return <p>{registration ? t().aircraft.notFound : t().aircraft.noneWithCharts}</p>;
  }
  const profile = profileFor(aircraft.registration);

  return (
    <>
      <PageTitle title={aircraft.registration} className="callsign">
        {aircraft.type}
      </PageTitle>
      <AircraftChips screen="tl" listed={listed} current={aircraft.registration} />
      {profile ? (
        <Planner key={aircraft.registration} aircraft={aircraft} profile={profile} />
      ) : (
        <p>{t().tl.unavailable}</p>
      )}
    </>
  );
}
