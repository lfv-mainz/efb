import { number } from '../i18n/format';
import { t } from '../i18n';
import type { LoadingProfile } from '../../scripts/loading-schema';
import type { Flown, Result, Weighed } from './calc';

const BOX = { left: 40, right: 312, top: 8, bottom: 188 };
const MARGIN_M = 0.025;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

interface Props {
  profile: LoadingProfile;
  weighed: Weighed;
  result: Result;
}

// Mass over centre of gravity: the permitted area, with take-off and landing in it.
export function Envelope({ profile, weighed, result }: Props) {
  const low = Math.floor((weighed.emptyMassKg - 25) / 50) * 50;
  const high = weighed.maxTakeoffKg + 30;
  const fore = profile.cgForeM - MARGIN_M;
  const aft = profile.cgAftM + MARGIN_M;
  const x = (arm: number) =>
    BOX.left + ((clamp(arm, fore, aft) - fore) / (aft - fore)) * (BOX.right - BOX.left);
  const y = (mass: number) =>
    BOX.bottom - ((clamp(mass, low, high) - low) / (high - low)) * (BOX.bottom - BOX.top);
  const masses = Array.from({ length: Math.floor((high - low) / 50) + 1 }, (_, i) => low + i * 50);
  const arms = [profile.cgForeM, (profile.cgForeM + profile.cgAftM) / 2, profile.cgAftM];
  const inside = (p: Flown) =>
    p.foreM >= profile.cgForeM && p.aftM <= profile.cgAftM && p.massKg <= weighed.maxTakeoffKg;
  const marks = [
    { kind: 'start', name: t().mb.takeoff, point: result.takeoff, dy: -8 },
    { kind: 'landung', name: t().mb.landing, point: result.landing, dy: 16 },
  ];

  return (
    <svg className="envelope" viewBox="0 0 320 220" role="img" aria-label={t().mb.diagram}>
      {masses.map((mass) => (
        <g key={mass}>
          <line className="grid" x1={BOX.left} x2={BOX.right} y1={y(mass)} y2={y(mass)} />
          <text x={BOX.left - 6} y={y(mass) + 4} textAnchor="end">
            {mass}
          </text>
        </g>
      ))}
      <rect
        className="area"
        x={x(profile.cgForeM)}
        y={y(weighed.maxTakeoffKg)}
        width={x(profile.cgAftM) - x(profile.cgForeM)}
        height={BOX.bottom - y(weighed.maxTakeoffKg)}
      />
      {arms.map((arm) => (
        <text key={arm} x={x(arm)} y={BOX.bottom + 14} textAnchor="middle">
          {number(arm, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
        </text>
      ))}
      <text x={BOX.right} y={214} textAnchor="end">
        {t().mb.axes}
      </text>
      <line
        className="path"
        x1={x(result.takeoff.armM)}
        y1={y(result.takeoff.massKg)}
        x2={x(result.landing.armM)}
        y2={y(result.landing.massKg)}
      />
      {marks.map(({ kind, name, point, dy }) => (
        <g key={kind} className={`mark ${kind}${inside(point) ? '' : ' outside'}`}>
          {/* How far the seat positions can move the centre of gravity. */}
          <line className="seats" x1={x(point.foreM)} x2={x(point.aftM)} y1={y(point.massKg)} y2={y(point.massKg)} />
          <circle cx={x(point.armM)} cy={y(point.massKg)} r={5} />
          <text x={x(point.armM) + 9} y={y(point.massKg) + dy}>
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}
