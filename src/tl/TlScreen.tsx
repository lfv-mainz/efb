import { t } from '../i18n';
import { useEffect, useState } from 'react';
import type { LoadingProfile } from '../../scripts/loading-schema';
import { AircraftChips } from '../aircraft/AircraftChips';
import { AircraftTitle } from '../aircraft/AircraftTitle';
import type { Aircraft } from '../data';
import { profileFor, rememberAircraft, typeFor, useAircraft } from '../aircraft/selection';
import { ConditionFields } from './ConditionFields';
import { Distances } from './Distances';
import { evaluate } from './evaluate';
import { MassFields } from './MassFields';
import { Prefill } from './Prefill';
import { useSaved, type Conditions, type Masses } from './saved';
import { SmallPrint } from '../SmallPrint';

const NO_MASSES: Masses = { takeoffKg: '', landingKg: '', fromMb: '' };
const START: Conditions = {
  runway: '',
  otherHeadingDeg: '',
  otherLengthM: '',
  otherElevationFt: '',
  windDirectionDeg: '',
  windKt: '',
  gustKt: '',
  tempC: '',
  qnhHpa: '',
  grass: false,
  wet: false,
  safety: true,
  asOf: '',
};

interface PlannerProps {
  aircraft: Aircraft;
  type: string;
  profile: LoadingProfile | undefined;
  titleAction: HTMLElement | null;
}

function Planner({ aircraft, type, profile, titleAction }: PlannerProps) {
  const [masses, setMasses] = useSaved(`efb.tl.masses.v1.${aircraft.registration}`, NO_MASSES);
  const [conditions, setConditions] = useSaved('efb.tl.conditions.v4', START);

  const evaluation = evaluate(type, masses, conditions, aircraft.weighing?.emptyMassKg);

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
          titleAction={titleAction}
        />
        <MassFields masses={masses} onChange={setMasses} />
        <ConditionFields conditions={conditions} onChange={setConditions} />
      </div>
      <div>
        <Distances evaluation={evaluation} />
        <SmallPrint>
          <p className="hint">{evaluation.note}</p>
        </SmallPrint>
      </div>
    </div>
  );
}

export function TlScreen({ registration }: { registration?: string }) {
  const { listed, aircraft } = useAircraft(registration, 'tl');
  const [titleAction, setTitleAction] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (registration) rememberAircraft(registration);
  }, [registration]);

  if (!aircraft) {
    return <p>{registration ? t().aircraft.notFound : t().aircraft.noneWithCharts}</p>;
  }
  const profile = aircraft.weighing ? profileFor(aircraft.registration) : undefined;
  const type = typeFor(aircraft.registration);

  return (
    <>
      <AircraftTitle aircraft={aircraft} actionRef={setTitleAction} />
      <AircraftChips screen="tl" listed={listed} current={aircraft.registration} />
      {type ? (
        <Planner
          key={aircraft.registration}
          aircraft={aircraft}
          type={type}
          profile={profile}
          titleAction={titleAction}
        />
      ) : (
        <p>{t().tl.unavailable}</p>
      )}
    </>
  );
}
