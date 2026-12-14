import type { SpeedSheet } from '../../scripts/speeds-schema';
import { fromData, t } from '../i18n';
import { number } from '../i18n/format';
import { BANKS, loadFactor, stallAt } from './stall';

const twoPlaces = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

/** Stall speeds by flap setting and bank, with the load factor that goes with each bank. */
export function StallTable({ stall, unit }: { stall: NonNullable<SpeedSheet['stall']>; unit: string }) {
  const words = t().speeds;
  const rows = stall.rows.map(({ flaps, speeds }) => ({
    flaps,
    cells: BANKS.map((bank, i) => stallAt(speeds[0], speeds[i]!, bank)),
  }));
  const anyCalculated = rows.some((row) => row.cells.some((cell) => cell.calculated));
  return (
    <>
      <table className="distances performance pattern" aria-label={words.stall}>
        <thead>
          <tr>
            <th scope="col">{words.stallShort}</th>
            {BANKS.map((bank) => (
              <th key={bank} scope="col">
                {bank}°
                <span className="second">
                  {words.loadFactor} {number(loadFactor(bank), twoPlaces)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ flaps, cells }) => (
            <tr key={flaps}>
              <th scope="row">{fromData(flaps)}</th>
              {cells.map((cell, i) => (
                <td key={BANKS[i]}>
                  {cell.speed}
                  {cell.calculated && '*'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">
        {words.stallConditions(unit, number(stall.massKg), stall.forwardCg ?? false)}
        {stall.note && ` ${words[stall.note]}`}
      </p>
      {anyCalculated && <p className="hint">{words.calculated}</p>}
    </>
  );
}
