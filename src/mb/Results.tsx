import { number } from '../i18n/format';
import { t } from '../i18n';
import type { Point, Result, Weighed } from './calc';
import { wholeKg } from './wholeKg';

const show = (point: Point) =>
  Number.isFinite(point.massKg) && Number.isFinite(point.armM)
    ? `${wholeKg(point.massKg)} kg · ${number(point.armM, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} m`
    : '–';

function Verdict({ problems, hasPilot }: { problems: string[]; hasPilot: boolean }) {
  if (problems.length > 0) {
    return (
      <div role="status" className="verdict bad">
        {problems.map((problem) => (
          <p key={problem}>✗ {problem}</p>
        ))}
      </div>
    );
  }
  return (
    <div role="status" className={hasPilot ? 'verdict good' : 'verdict'}>
      <p>{hasPilot ? `✓ ${t().mb.within}` : t().mb.enterPilot}</p>
    </div>
  );
}

interface Props {
  result: Result;
  hasPilot: boolean;
  weighed: Weighed;
}

export function Results({ result, hasPilot, weighed }: Props) {
  return (
    <>
      <dl className="results">
        <dt>{t().mb.empty}</dt>
        <dd>{show({ massKg: weighed.emptyMassKg, armM: weighed.armM })}</dd>
        <dt>{t().mb.takeoff}</dt>
        <dd>{show(result.takeoff)}</dd>
        <dt>{t().mb.landing}</dt>
        <dd>{show(result.landing)}</dd>
        <dt>{t().mb.zeroFuel}</dt>
        <dd>{show(result.zeroFuel)}</dd>
      </dl>
      <Verdict problems={result.problems} hasPilot={hasPilot} />
    </>
  );
}
