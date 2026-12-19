import type { SpeedSheet } from '../../scripts/speeds-schema';
import { fromData, t } from '../i18n';
import { language } from '../i18n/language';
import { SmallPrint } from '../SmallPrint';
import { StallTable } from './StallTable';

const REFERENCE = [
  ['vx', 'Vx'],
  ['vy', 'Vy'],
  ['vfeTakeoff', 'Vfe'],
  ['vfe', 'Vfe'],
  ['vs0', 'Vs0'],
  ['vref', 'Vref'],
  ['vg', 'Vg'],
  ['vgTakeoff', 'Vg'],
  ['va', 'Va'],
  ['vno', 'Vno'],
  ['vne', 'Vne'],
  ['vpd', 'Vpd'],
] as const;

/** The speeds for the pattern, the reference speeds and the stall speeds of one aircraft. */
export function SpeedsSheet({ sheet }: { sheet: SpeedSheet }) {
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
          {sheet.factsheet && <p className="hint">{words.factsheetSource(sheet.factsheet)}</p>}
        </SmallPrint>
      </div>
    </div>
  );
}

/** The club factsheet's procedures, step by step. */
export function Procedures({ sheet }: { sheet: SpeedSheet }) {
  const words = t().speeds;
  return (
    <div className="procedures">
      {sheet.procedures?.map(({ name, steps }) => (
        <section key={name}>
          <h3>{words.procedureNames[name]}</h3>
          <ul>
            {steps.map((step) => (
              <li key={step.de}>{step[language()]}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
