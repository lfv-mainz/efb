import { t } from '../i18n';
import { useState } from 'react';
import type { LoadingProfile } from '../../scripts/loading-schema';
import { PageTitle } from '../PageTitle';
import type { Aircraft } from '../data';
import { profileFor, typeFor, useAircraft } from '../aircraft/selection';
import { ConditionFields } from './ConditionFields';
import { Distances } from './Distances';
import { evaluate } from './evaluate';
import { MassFields } from './MassFields';
import { Prefill } from './Prefill';
import { CONDITIONS_KEY, massesKey, NO_MASSES, START, useSaved } from './saved';
import { SmallPrint } from '../SmallPrint';
import { ClearButton } from '../aircraft/ClearButton';

interface PlannerProps {
  aircraft: Aircraft;
  type: string;
  profile: LoadingProfile | undefined;
  titleAction: HTMLElement | null;
}

function Planner({ aircraft, type, profile, titleAction }: PlannerProps) {
  const [masses, setMasses] = useSaved(massesKey(aircraft.registration), NO_MASSES);
  const [conditions, setConditions] = useSaved(CONDITIONS_KEY, START);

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
        {/* Masses then follow M&B again; the weather comes with the refresh button. */}
        <ClearButton
          into={titleAction}
          onClear={() => {
            setMasses(NO_MASSES);
            setConditions(START);
          }}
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
  const { aircraft } = useAircraft(registration);
  const [titleAction, setTitleAction] = useState<HTMLElement | null>(null);

  if (!aircraft) {
    return <p>{registration ? t().aircraft.notFound : t().aircraft.noneWithCharts}</p>;
  }
  const profile = aircraft.weighing ? profileFor(aircraft.registration) : undefined;
  const type = typeFor(aircraft.registration);

  return (
    <>
      <PageTitle title={t().nav.tl} actionRef={setTitleAction}>
        {t().pageLine.tl}
      </PageTitle>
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
