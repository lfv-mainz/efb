// The US (FAA) flight categories, from visibility and ceiling. They are not the European VFR minima.
export type Category = 'VFR' | 'MVFR' | 'IFR' | 'LIFR';

const METRES_PER_MILE = 1609.344;
const NO_CLOUD = ['NSC', 'NCD', 'SKC', 'CLR', 'CAVOK'];

/** Metres from "8000", "10SM", "1/2SM" or "1 1/2SM". */
function visibility(report: string): number | null {
  const miles = /\s[PM]?(?:(\d+) )?(\d+)(?:\/(\d+))?SM\b/.exec(report);
  if (miles) {
    const [, whole = '0', top, bottom = '1'] = miles;
    return (Number(whole) + Number(top) / Number(bottom)) * METRES_PER_MILE;
  }
  const metres = /\s(\d{4})(?:NDV)?(?=\s|$)/.exec(report);
  return metres ? Number(metres[1]) : null;
}

/** Feet of the lowest broken or overcast layer; Infinity without one, null if not reported. */
function ceiling(report: string): number | null {
  const layers = [...report.matchAll(/\s(FEW|SCT|BKN|OVC|VV)(\d{3}|\/\/\/)/g)];
  const covering = layers.filter(([, amount]) => amount === 'BKN' || amount === 'OVC' || amount === 'VV');
  if (covering.some(([, , height]) => height === '///')) return null;
  if (covering.length > 0) return Math.min(...covering.map(([, , height]) => Number(height) * 100));
  const said = layers.length > 0 || NO_CLOUD.some((word) => report.includes(` ${word}`));
  return said ? Infinity : null;
}

export function flightCategory(raw: string): Category | null {
  // Only what is observed now; trend and remarks follow behind.
  const report = raw.split(/\s(?:RMK|TEMPO|BECMG|NOSIG)\b/)[0]!;
  const cavok = /\sCAVOK\b/.test(report);
  const metres = cavok ? Infinity : visibility(report);
  const feet = ceiling(report);
  // Either of the two is enough for the lowest category, even with the other unmeasured.
  if ((metres !== null && metres < METRES_PER_MILE) || (feet !== null && feet < 500)) return 'LIFR';
  if (metres === null || feet === null) return null;
  if (metres < 3 * METRES_PER_MILE || feet < 1000) return 'IFR';
  // 8000 m is how five miles are written in metres.
  if (metres <= 8000 || feet <= 3000) return 'MVFR';
  return 'VFR';
}
