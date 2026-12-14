import { useEffect } from 'react';
import type { SpeedSheet } from '../../scripts/speeds-schema';
import { AircraftChips } from '../aircraft/AircraftChips';
import { AircraftTitle } from '../aircraft/AircraftTitle';
import { rememberAircraft, sheetFor, useAircraft } from '../aircraft/selection';
import { fromData, t } from '../i18n';
import { SmallPrint } from '../SmallPrint';
import { StallTable } from './StallTable';

const REFERENCE = [
  ['vx', 'Vx'],
  ['vy', 'Vy'],
  ['vfe', 'Vfe'],
  ['vs0', 'Vs0'],
  ['va', 'Va'],
  ['vne', 'Vne'],
] as const;

function Sheet({ sheet }: { sheet: SpeedSheet }) {
  const words = t().speeds;
  const title = sheet.basis === 'manual' ? words.recommended : words.pattern;
  return (
    <div className="columns">
      <table className="distances performance pattern" aria-label={title}>
        <thead>
          <tr>
            <th scope="col">{title}</th>
            <th scope="col">{sheet.unit}</th>
            <th scope="col">{words.flaps}</th>
          </tr>
        </thead>
        <tbody>
          {sheet.pattern.map(({ phase, kt, flaps, note }) => (
            <tr key={`${phase} ${flaps}`}>
              <th scope="row">
                {words[phase]}
                {sheet.power[phase] && <span className="second">{fromData(sheet.power[phase])}</span>}
                {note && <span className="second">{words[note]}</span>}
              </th>
              <td>{kt}</td>
              <td>{flaps ? fromData(flaps) : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div>
        <table className="distances performance pattern" aria-label={words.reference}>
          <thead>
            <tr>
              <th scope="col">{words.reference}</th>
              <th scope="col">{sheet.unit}</th>
            </tr>
          </thead>
          <tbody>
            {REFERENCE.filter(([key]) => sheet.reference[key] !== undefined).map(([key, name]) => (
              <tr key={key}>
                <th scope="row">
                  {name}
                  <span className="second">{words[key]}</span>
                </th>
                <td>{sheet.reference[key]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {sheet.remark && <p className="notice">{words[sheet.remark]}</p>}
        {sheet.stall && <StallTable stall={sheet.stall} unit={sheet.unit} />}
        <SmallPrint>
          <p className="hint">
            {sheet.basis === 'manual' ? words.manualSource(sheet.source) : words.source(sheet.source)}
          </p>
          {sheet.stall && <p className="hint">{words.stallSource(sheet.stall.source)}</p>}
        </SmallPrint>
      </div>
    </div>
  );
}

export function SpeedsScreen({ registration }: { registration?: string }) {
  const { listed, aircraft } = useAircraft(registration, 'speeds');

  useEffect(() => {
    if (registration) rememberAircraft(registration);
  }, [registration]);

  if (!aircraft) {
    return <p>{registration ? t().aircraft.notFound : t().aircraft.noneSelected}</p>;
  }
  const sheet = sheetFor(aircraft.registration);

  return (
    <>
      <AircraftTitle aircraft={aircraft} />
      <AircraftChips screen="speeds" listed={listed} current={aircraft.registration} />
      {sheet ? <Sheet sheet={sheet} /> : <p>{t().speeds.unavailable}</p>}
    </>
  );
}
