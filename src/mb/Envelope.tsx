import { number } from '../i18n/format';
import { t } from '../i18n';
import type { LoadingProfile } from '../../scripts/loading-schema';
import { limitAt, type Flown, type Result, type Weighed } from './calc';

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
  const low = profile.diagramFromKg ?? Math.floor((weighed.emptyMassKg - 25) / 50) * 50;
  const high = weighed.maxTakeoffKg + 30;
  // Every mass where a limit bends, from the bottom of the diagram to the maximum.
  const bends = [profile.cgForeM, profile.cgAftM].flatMap((l) => (typeof l === 'number' ? [] : l.map(([mass]) => mass!)));
  const corners = [...new Set([low, ...bends.filter((m) => m > low && m < weighed.maxTakeoffKg), weighed.maxTakeoffKg])].sort((a, b) => a - b);
  const forward = corners.map((mass) => limitAt(profile.cgForeM, mass));
  const rear = corners.map((mass) => limitAt(profile.cgAftM, mass));
  const fore = Math.min(...forward) - MARGIN_M;
  const aft = Math.max(...rear) + MARGIN_M;
  const x = (arm: number) =>
    BOX.left + ((clamp(arm, fore, aft) - fore) / (aft - fore)) * (BOX.right - BOX.left);
  const y = (mass: number) =>
    BOX.bottom - ((clamp(mass, low, high) - low) / (high - low)) * (BOX.bottom - BOX.top);
  const masses = Array.from({ length: Math.floor((high - low) / 50) + 1 }, (_, i) => low + i * 50);
  const [first, last] = [Math.min(...forward), Math.max(...rear)];
  const arms = [first, (first + last) / 2, last];
  const inside = (p: Flown) =>
    p.foreM >= limitAt(profile.cgForeM, p.massKg) && p.aftM <= limitAt(profile.cgAftM, p.massKg) && p.massKg <= weighed.maxTakeoffKg;
  const corner = (arm: number, i: number) => `${x(arm)},${y(corners[i]!)}`;
  const area = [...forward.map(corner), ...rear.map(corner).reverse()].join(' ');
  // Where it is the same as the take-off mass, the top edge of the area already shows it.
  const landingKg = profile.maxLandingKg < weighed.maxTakeoffKg ? profile.maxLandingKg : null;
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
      <polygon className="area" points={area} />
      {landingKg !== null && (
        <g className="landing-limit">
          <line
            x1={x(limitAt(profile.cgForeM, landingKg))}
            x2={x(limitAt(profile.cgAftM, landingKg))}
            y1={y(landingKg)}
            y2={y(landingKg)}
          />
          <text x={x(limitAt(profile.cgAftM, landingKg)) - 4} y={y(landingKg) - 4} textAnchor="end">
            {t().mb.landingLimit(landingKg)}
          </text>
        </g>
      )}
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
