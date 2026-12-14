import { number } from '../i18n/format';
import { t } from '../i18n';
import { SAFETY } from './calc';
import type { Evaluation, Row } from './evaluate';
import { Reserve } from './Reserve';

function Lines({ name, row, safety }: { name: string; row: Row; safety: number }) {
  if ('reason' in row) {
    return (
      <tr>
        <th scope="row">{name}</th>
        <td colSpan={3}>{row.reason}</td>
      </tr>
    );
  }
  const verdict = <td className={row.fits ? 'good' : 'bad'}>{row.fits ? '✓' : t().tl.tooShort}</td>;
  return (
    <>
      {row.plain && (
        <tr className="plain">
          <th scope="row">{name}</th>
          <td>{row.plain.rollM} m</td>
          <td>{row.plain.distanceM} m</td>
          <td />
        </tr>
      )}
      <tr>
        <th scope="row">{row.plain ? `${name} × ${number(safety, { minimumFractionDigits: 2 })}` : name}</th>
        <td>{row.rollM} m</td>
        <td>{row.distanceM} m</td>
        {verdict}
      </tr>
    </>
  );
}

export function Distances({ evaluation }: { evaluation: Evaluation }) {
  return (
    <>
      {evaluation.pressure && (
        <p className="pressure">
          <strong>{t().tl.pressure(Math.round(evaluation.pressure.altitudeFt))}</strong>
          <span className="hint">
            {t().tl.pressureFrom(Math.round(evaluation.pressure.elevationFt), evaluation.pressure.qnhHpa)}
          </span>
        </p>
      )}
      <table className="distances">
        <thead>
          <tr>
            <td />
            <th scope="col">{t().tl.groundRoll}</th>
            <th scope="col">{t().tl.over15}</th>
            <th scope="col">{t().tl.runwayColumn}</th>
          </tr>
        </thead>
        <tbody>
          <Lines name={t().mb.takeoff} row={evaluation.takeoff} safety={SAFETY.takeoff} />
          <Lines name={t().mb.landing} row={evaluation.landing} safety={SAFETY.landing} />
        </tbody>
      </table>
      <p role="status">{evaluation.status}</p>
      {evaluation.warning && (
        <p role="alert" className="bad">
          {evaluation.warning}
        </p>
      )}
      <Reserve name={t().mb.takeoff} row={evaluation.takeoff} />
      <Reserve name={t().mb.landing} row={evaluation.landing} />
      {evaluation.speedsKias && (
        <p className="speeds">
          <span>{t().tl.speedsTakeoff(evaluation.speedsKias.liftOff, evaluation.speedsKias.takeoffAt15m)}</span>
          <span>{t().tl.speedsLanding(evaluation.speedsKias.approach, evaluation.speedsKias.touchdown)}</span>
        </p>
      )}
    </>
  );
}
