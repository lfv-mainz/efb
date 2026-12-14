import type { Cruise } from '../../scripts/cruise-schema';
import type { Simple } from '../../scripts/tables-schema';
import { fromLitres, unitName, type FuelUnit } from '../fuelUnits';
import { number } from '../i18n/format';
import { t } from '../i18n';
import type { Evaluation, Plan } from './evaluate';
import type { Model } from './model';
import { CruiseTable, SegmentHint, SegmentTable, TripTable } from './Tables';
import { SmallPrint } from '../SmallPrint';

const signed = (value: number) => (value >= 0 ? '+' : '') + number(value, { maximumFractionDigits: 0 });

const aquilaPages = (c: Cruise) =>
  [c.climb, c.trueAirspeed, c.power, c.endurance, c.descent]
    .flatMap((set) => set.page.split(', '))
    .filter((page, i, all) => all.indexOf(page) === i)
    .toSorted((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .join(', ');

const pagesOf = ({ source }: Model) => (source.kind === 'aquila' ? aquilaPages(source.data) : source.data.pages);

/** What goes without saying for the manual in question. */
function cruiseNotes({ source }: Model, plan: Plan): string {
  const words = t().perf;
  if (source.kind !== 'aquila')
    return {
      table: words.tableHint,
      fixed: words.fixedHint,
      rpm: words.rpmHint,
      flow: words.flowHint,
      map: words.mapHint,
    }[source.kind];
  return [
    plan.settings.some((s) => s.noEco) ? `${words.noEco}.` : '',
    words.cruiseHint,
    source.data.lowFuelIndication ? words.lowIndication : '',
    words.fairings(source.data.fairingsLossPercent),
  ]
    .filter(Boolean)
    .join(' ');
}

function Conditions({ plan }: { plan: Plan }) {
  const density = plan.densityFt === null ? '–' : String(Math.round(plan.densityFt / 10) * 10);
  return (
    <p className="pressure">
      <strong>{t().perf.pressure(plan.pressureFt)}</strong>
      <span className="hint">{t().perf.conditions(density, signed(plan.isaDeviationC), plan.fieldPressureFt)}</span>
    </p>
  );
}

function CruiseSection({ model, plan, unit }: { model: Model; plan: Plan; unit: FuelUnit }) {
  if (plan.settings.length === 0) return <p className="notice">{t().perf.noSetting}</p>;
  return (
    <>
      <CruiseTable settings={plan.settings} unit={unit} />
      <p className="hint">{cruiseNotes(model, plan)}</p>
    </>
  );
}

function TripSection({ model, plan, unit }: { model: Model; plan: Plan; unit: FuelUnit }) {
  const { trips } = plan;
  if (plan.settings.length === 0) return null;
  if (typeof trips === 'string') return <p className="notice">{trips}</p>;
  const { taxiL, reserveL, reserveMin } = model.fuel;
  const amount = (litres: number) => `${number(fromLitres(litres, unit))} ${unitName(unit)}`;
  return (
    <>
      <TripTable trips={trips} unit={unit} />
      {trips.reserveMin < reserveMin && <p className="notice">{t().perf.lowReserve(trips.reserveMin)}</p>}
      <p className="hint">
        {model.source.kind === 'aquila'
          ? t().perf.enduranceHint(number(taxiL), number(trips.reserveMin), number(reserveL))
          : t().perf.simpleEnduranceHint(taxiL ? amount(taxiL) : null, number(trips.reserveMin))}
      </p>
    </>
  );
}

/** How the climb was counted, or that it was not. */
function ClimbNote({ data }: { data: Simple }) {
  if (!('climb' in data) || !data.climb) return <p className="notice">{t().perf.noClimb}</p>;
  const hint = t().perf.tableClimbHint(data.climbPercent);
  return <p className="hint">{data.climbRemark ? `${hint} ${t().perf.climbFromGraph}` : hint}</p>;
}

export function Results({ model, evaluation, unit }: { model: Model; evaluation: Evaluation; unit: FuelUnit }) {
  const { plan, status } = evaluation;
  const { source } = model;
  return (
    <>
      {plan && <Conditions plan={plan} />}
      <p role="status">{status}</p>
      {plan && (
        <>
          <CruiseSection model={model} plan={plan} unit={unit} />
          <TripSection model={model} plan={plan} unit={unit} />
          {plan.climb !== undefined && <SegmentTable climb={plan.climb} descent={plan.descent} unit={unit} />}
          {source.kind === 'aquila' && <SegmentHint cruise={source.data} />}
          {source.kind !== 'aquila' && <ClimbNote data={source.data} />}
        </>
      )}
      {source.kind === 'flow' && <p className="notice">{t().perf.sampleManual}</p>}
      <SmallPrint>
        <p className="hint">{t().perf.source(source.data.manual, pagesOf(model))}</p>
      </SmallPrint>
    </>
  );
}
