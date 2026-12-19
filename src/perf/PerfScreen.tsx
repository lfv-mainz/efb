import { useState } from 'react';
import { PageTitle } from '../PageTitle';
import { ClearButton } from '../aircraft/ClearButton';
import { fuelUnitFor, profileFor, typeFor, useAircraft } from '../aircraft/selection';
import { unitSuffix } from '../fuelUnits';
import { t } from '../i18n';
import { useSaved } from '../tl/saved';
import { evaluate } from './evaluate';
import { modelFor, type Model } from './model';
import { Inputs } from './Inputs';
import { Results } from './Results';
import { FLIGHT_KEY, NEW_FLIGHT, NO_TANKS, tanksKey } from './saved';

interface PlannerProps {
  registration: string;
  usableFuelL: number;
  hasMb: boolean;
  model: Model;
  titleAction: HTMLElement | null;
}

function Planner({ registration, usableFuelL, hasMb, model, titleAction }: PlannerProps) {
  const unit = fuelUnitFor(registration);
  // Weather and altitude are the same whichever aircraft; the tanks are each aircraft's own.
  const [flight, setFlight] = useSaved(FLIGHT_KEY, NEW_FLIGHT);
  const [tanks, setTanks] = useSaved(tanksKey(registration, unitSuffix(unit)), NO_TANKS);
  const clear = () => {
    setFlight(NEW_FLIGHT);
    setTanks(NO_TANKS);
  };

  return (
    <div className="columns">
      <div>
        <Inputs
          registration={registration}
          usableFuelL={usableFuelL}
          hasMb={hasMb}
          flight={flight}
          onFlight={setFlight}
          tanks={tanks}
          onTanks={setTanks}
          titleAction={titleAction}
        />
        <ClearButton into={titleAction} onClear={clear} />
      </div>
      <div>
        <Results model={model} evaluation={evaluate(model, usableFuelL, flight, tanks.fuelL, unit)} unit={unit} />
      </div>
    </div>
  );
}

export function PerfScreen({ registration }: { registration?: string }) {
  const { aircraft } = useAircraft(registration);
  const [titleAction, setTitleAction] = useState<HTMLElement | null>(null);

  if (!aircraft) {
    return <p>{registration ? t().aircraft.notFound : t().aircraft.noneSelected}</p>;
  }
  const profile = aircraft.weighing ? profileFor(aircraft.registration) : undefined;
  const type = typeFor(aircraft.registration);
  const model = type ? modelFor(type) : undefined;
  const usableFuelL = profile ? profile.usableFuelL + (profile.secondTank?.usableFuelL ?? 0) : model?.usableFuelL;

  return (
    <>
      <PageTitle title={t().nav.perf} actionRef={setTitleAction}>
        {t().pageLine.perf}
      </PageTitle>
      {model && usableFuelL !== undefined ? (
        <Planner
          key={aircraft.registration}
          registration={aircraft.registration}
          usableFuelL={usableFuelL}
          hasMb={profile !== undefined}
          model={model}
          titleAction={titleAction}
        />
      ) : (
        <p>{t().perf.unavailable}</p>
      )}
    </>
  );
}
