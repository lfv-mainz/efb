import { GAL_L } from '../fuelUnits';
import type { CruiseTables, FixedCruise, FlowCruise, MapCruise, RpmCruise } from '../../scripts/tables-schema';
import { interpolate } from '../tl/calc';
import { climbSegment, isaTempC, type Setting } from './calc';

const KMH_PER_KT = 1.852;
const POWERS = [55, 65, 75];
// The tables' rows at this propeller speed cover the usual cruise powers.
const CRUISE_RPM = 2500;
const OFFSETS_C = [-30, 0, 30];

const oneDecimal = (value: number) => Math.round(value * 10) / 10;
const upOneDecimal = (value: number) => Math.ceil(value * 10 - 1e-6) / 10;

interface Values {
  mp: number;
  ktas: number;
  gph: number;
}

/** A given percentage of power within one altitude block at one temperature, or null outside it. */
function inBlock(rows: CruiseTables['cruise'][number]['rows'], deviationC: number, power: number): Values | null {
  const points = rows
    .filter(([rpm]) => rpm === CRUISE_RPM)
    .map(([, mp, ...values]) => {
      const column = (i: number) => interpolate(OFFSETS_C, [values[i]!, values[i + 3]!, values[i + 6]!], deviationC);
      return { power: column(0), mp, ktas: column(1), gph: column(2) };
    })
    .toSorted((a, b) => a.power - b.power);
  const powers = points.map((p) => p.power);
  if (power < powers[0]! || power > powers.at(-1)!) return null;
  const read = (key: keyof Values) =>
    interpolate(
      powers,
      points.map((p) => p[key]),
      power,
    );
  return { mp: read('mp'), ktas: read('ktas'), gph: read('gph') };
}

function atAltitude(data: CruiseTables, paFt: number, deviationC: number, power: number): Values | null {
  const blocks = data.cruise;
  const upper = blocks.findIndex((b) => b.altitudeFt >= paFt);
  if (upper < 0 || paFt < blocks[0]!.altitudeFt) return null;
  const above = blocks[upper]!;
  const high = inBlock(above.rows, deviationC, power);
  if (above.altitudeFt === paFt || !high) return high;
  const below = blocks[upper - 1]!;
  const low = inBlock(below.rows, deviationC, power);
  if (!low) return null;
  const between = (key: keyof Values) => interpolate([below.altitudeFt, above.altitudeFt], [low[key], high[key]], paFt);
  return { mp: between('mp'), ktas: between('ktas'), gph: between('gph') };
}

const setting = (name: string, rpm: number, mpInHg: number | null, lph: number, ktas: number): Setting => ({
  name,
  rpm,
  propRpm: null,
  mpInHg,
  fuelLph: lph,
  planLph: lph,
  ktas: Math.round(ktas),
  noEco: false,
});

export function tableSettings(data: CruiseTables, paFt: number, tempC: number): Setting[] {
  const deviation = tempC - isaTempC(paFt);
  if (deviation < OFFSETS_C[0]! || deviation > OFFSETS_C.at(-1)!) return [];
  return POWERS.flatMap((power) => {
    const found = atAltitude(data, paFt, deviation, power);
    if (!found) return [];
    return setting(`${power} %`, CRUISE_RPM, oneDecimal(found.mp), upOneDecimal(found.gph * GAL_L), found.ktas);
  });
}

export const fixedSettings = (data: FixedCruise): Setting[] =>
  data.settings.map((s) => setting(s.name, s.rpm, null, s.lph, s.kmh / KMH_PER_KT));

/** What a climb table needs, whichever way the manual gives the cruise. */
export type Climbing = Pick<CruiseTables, 'climb' | 'climbPercent' | 'pages'>;

export function tableClimb(data: Climbing, fromFt: number, toFt: number, isaDeviationC: number) {
  const column = (i: 0 | 1 | 2 | 3) => data.climb.map((row) => row[i]);
  const graph = {
    altitudesFt: column(0),
    timeMin: column(1),
    fuelL: column(2).map((gallons) => gallons * GAL_L),
    distanceNm: column(3),
    isaStepC: 10,
    percent: data.climbPercent,
    page: data.pages,
    speedsKias: [],
  };
  return climbSegment(graph as unknown as Parameters<typeof climbSegment>[0], fromFt, toFt, isaDeviationC);
}

type Block = RpmCruise['settings'][number]['blocks'][number];

/** Rpm and speed in one altitude block, or null outside the temperatures it has. */
function inRpmBlock({ isa, rpm, ktas }: Block, deviationC: number) {
  const [cold, warm] = [isa[0]!, isa.at(-1)!];
  if (deviationC < cold || deviationC > warm) return null;
  if (cold === warm) return { rpm: rpm[0]!, ktas: ktas[0] };
  return { rpm: interpolate(isa, rpm, deviationC), ktas: interpolate([cold, warm], ktas, deviationC) };
}

export function rpmSettings(data: RpmCruise, paFt: number, tempC: number): Setting[] {
  const deviation = Math.round((tempC - isaTempC(paFt)) * 10) / 10;
  return data.settings.flatMap(({ name, gph, blocks }) => {
    const upper = blocks.findIndex((b) => b.altitudeFt >= paFt);
    if (upper < 0 || paFt < blocks[0]!.altitudeFt) return [];
    const above = blocks[upper]!;
    const around = above.altitudeFt === paFt ? [above] : [blocks[upper - 1]!, above];
    const found = around.map((b) => inRpmBlock(b, deviation));
    if (found.some((value) => value === null)) return [];
    const read = (key: 'rpm' | 'ktas') =>
      found.length === 1
        ? found[0]![key]
        : interpolate(
            around.map((b) => b.altitudeFt),
            found.map((value) => value![key]),
            paFt,
          );
    return setting(name, Math.round(read('rpm') / 10) * 10, null, upOneDecimal(gph * GAL_L), read('ktas'));
  });
}

/** MAP and speed for a given fuel flow, between the rows and the two altitudes around it. */
export function flowSettings(data: FlowCruise, paFt: number): Setting[] {
  const { blocks } = data;
  const upper = blocks.findIndex((b) => b.altitudeFt >= paFt);
  if (upper < 0 || paFt < blocks[0]!.altitudeFt) return [];
  const around = blocks[upper]!.altitudeFt === paFt ? [blocks[upper]!] : [blocks[upper - 1]!, blocks[upper]!];
  return data.flows.flatMap((flow) => {
    const found = around.map(({ rows }) => {
      const flows = rows.map((r) => r[0]);
      if (flow < flows[0]! || flow > flows.at(-1)!) return null;
      return {
        mp: interpolate(
          flows,
          rows.map((r) => r[1]),
          flow,
        ),
        kmh: interpolate(
          flows,
          rows.map((r) => r[2]),
          flow,
        ),
      };
    });
    if (found.some((value) => value === null)) return [];
    const read = (key: 'mp' | 'kmh') =>
      found.length === 1
        ? found[0]![key]
        : interpolate(
            around.map((b) => b.altitudeFt),
            found.map((value) => value![key]),
            paFt,
          );
    return setting(`${flow} l/h`, data.rpm, oneDecimal(read('mp')), flow, read('kmh') / KMH_PER_KT);
  });
}

/** One altitude's rows at a temperature, by propeller speed, highest manifold pressure first. */
function atRpm(rows: MapCruise['cruise'][number]['rows'], deviationsC: number[], deviationC: number, rpm: number) {
  return rows
    .filter(([r]) => r === rpm)
    .toSorted((a, b) => b[1] - a[1])
    .map(([, mp, ...values]) => {
      const column = (i: number) => interpolate(deviationsC, [values[i]!, values[i + 3]!, values[i + 6]!], deviationC);
      return { mp, power: column(0), lph: column(1), kmh: column(2) };
    });
}

/**
 * The manual's own rows, each a manifold pressure at a propeller speed. Between two altitudes
 * the rows of one speed are paired from the highest pressure down; a row without a partner is left out.
 */
export function mapSettings(data: MapCruise, paFt: number, tempC: number): Setting[] {
  const deviation = Math.round((tempC - isaTempC(paFt)) * 10) / 10;
  const { cruise: blocks, deviationsC } = data;
  if (deviation < deviationsC[0] || deviation > deviationsC[2]) return [];
  const upper = blocks.findIndex((b) => b.altitudeFt >= paFt);
  if (upper < 0 || paFt < blocks[0]!.altitudeFt) return [];
  const above = blocks[upper]!;
  const below = above.altitudeFt === paFt ? above : blocks[upper - 1]!;
  const share = below === above ? 0 : (paFt - below.altitudeFt) / (above.altitudeFt - below.altitudeFt);
  const speeds = [...new Set(above.rows.map(([rpm]) => rpm))].toSorted((a, b) => a - b);
  return speeds.flatMap((rpm) => {
    const high = atRpm(above.rows, deviationsC, deviation, rpm);
    const low = atRpm(below.rows, deviationsC, deviation, rpm);
    return low
      .slice(0, high.length)
      .map((row, i) => {
        const read = (key: keyof typeof row) => row[key] + (high[i]![key] - row[key]) * share;
        const name = `${Math.round(read('power'))} % · ${rpm}`;
        return setting(name, rpm, oneDecimal(read('mp')), oneDecimal(read('lph')), read('kmh') / KMH_PER_KT);
      })
      .toReversed();
  });
}
