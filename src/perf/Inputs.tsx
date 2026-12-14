import { useState } from 'react';
import { fuelUnitFor } from '../aircraft/selection';
import { fromLitres, unitName } from '../fuelUnits';
import { number } from '../i18n/format';
import { given } from '../number';
import { t } from '../i18n';
import { readInputs } from '../mb/savedInputs';
import { IntoTitle } from '../aircraft/IntoTitle';
import { Field } from '../tl/Fields';
import { TransferButton } from '../tl/TransferButton';
import type { Flight, Tanks } from './saved';

interface Props {
  registration: string;
  usableFuelL: number;
  /** False without a weighing: then there is no M&B to take the fuel from. */
  hasMb: boolean;
  flight: Flight;
  onFlight: (patch: Partial<Flight>) => void;
  tanks: Tanks;
  onTanks: (patch: Partial<Tanks>) => void;
  titleAction: HTMLElement | null;
}

/** The fuel typed into the M&B, of both tanks where there are two; '' without any. */
function fuelInMb(registration: string): string {
  const stored = readInputs(registration);
  const [main, second] = [stored?.fuelL.trim() ?? '', stored?.fuel2L.trim() ?? ''];
  return main !== '' && second !== '' ? number(given(main) + given(second)) : main || second;
}

export function Inputs({ registration, usableFuelL, hasMb, flight, onFlight, tanks, onTanks, titleAction }: Props) {
  const [noFuel, setNoFuel] = useState(false);
  const unit = fuelUnitFor(registration);
  const inMb = fuelInMb(registration);
  const changed = tanks.fromMb !== '' && inMb !== tanks.fromMb;
  const copy = () => {
    setNoFuel(inMb === '');
    if (inMb !== '') onTanks({ fuelL: inMb, fromMb: inMb });
  };
  const field = (label: string, key: keyof Flight, signed = false) => (
    <Field label={label} signed={signed} value={flight[key]} onChange={(value) => onFlight({ [key]: value })} />
  );

  return (
    <>
      {hasMb && (
        <IntoTitle into={titleAction}>
          <TransferButton icon="mb" short={t().tl.copyMbShort} title={t().perf.copyMb} onClick={copy} />
        </IntoTitle>
      )}
      {noFuel && <p className="hint">{t().perf.noMbFuel}</p>}
      {changed && <p className="notice">{t().tl.mbChanged}</p>}
      <div className="fields">
        {field(t().perf.altitude, 'altitudeFt')}
        {field(t().tl.qnh, 'qnhHpa')}
        {field(t().perf.temp, 'tempC', true)}
        {field(t().perf.elevation, 'elevationFt', true)}
        <Field label={t().perf.fuel(unitName(unit))} value={tanks.fuelL} onChange={(fuelL) => onTanks({ fuelL })} />
        {field(t().perf.reserve, 'reserveMin')}
      </div>
      <p className="hint">
        {t().perf.inputHint} {t().perf.usable(`${number(fromLitres(usableFuelL, unit))} ${unitName(unit)}`)}
      </p>
    </>
  );
}
