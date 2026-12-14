import { z } from 'zod';

const positive = z.number().positive();
const page = z.string().regex(/^5-\d+/);
const rising = (values: number[]) => values.every((v, i) => i === 0 || v > values[i - 1]!);
const altitudes = z.array(z.number().min(0).max(16000)).min(2).refine(rising, 'altitudes out of order');

// [pressure altitude ft, rpm, manifold pressure inHg, fuel l/h, propeller rpm if the table has both]
const row = z.tuple(
  [z.number().min(0), positive, z.number().min(10).max(32), z.number().min(10).max(35)],
  z.number().positive(),
);

const setting = z.strictObject({
  name: z.string().min(1),
  /** From this pressure altitude on the manual shades the setting "No ECO Mode". */
  noEcoFromFt: z.number().min(0).optional(),
  rows: z
    .array(row)
    .min(2)
    .refine((rows) => rising(rows.map((r) => r[0])), 'altitudes out of order'),
});

const power = z.strictObject({
  page,
  /** Correction for every 10 °C away from ISA, in percent. */
  mpPercentPer10C: positive,
  fuelPercentPer10C: positive,
  settings: z.array(setting).min(1),
});

// Graph lines as [density altitude ft, KTAS] points.
const line = z
  .array(z.tuple([z.number(), z.number().min(80).max(150)]))
  .min(2)
  .refine((points) => rising(points.map((p) => p[0])), 'density altitudes out of order');

const trueAirspeed = z.strictObject({
  page,
  /** Keyed by the name of the power setting. */
  lines: z.record(z.string(), line),
  fullThrottle: line,
});

const densityAltitude = z
  .strictObject({
    page,
    tempsC: z.array(z.number()).min(2).refine(rising, 'temperatures out of order'),
    pressureAltitudesFt: altitudes,
    /** One row per pressure altitude; null where the graph does not reach. */
    values: z.array(z.array(z.number().nullable())),
  })
  .refine(
    (d) => d.values.length === d.pressureAltitudesFt.length && d.values.every((v) => v.length === d.tempsC.length),
    'density altitude table has the wrong shape',
  );

const segment = {
  page,
  altitudesFt: altitudes,
  fuelL: z.array(z.number().min(0)),
  timeMin: z.array(z.number().min(0)),
  distanceNm: z.array(z.number().min(0)),
};
interface Segment {
  altitudesFt: number[];
  fuelL: number[];
  timeMin: number[];
  distanceNm: number[];
}
const complete = (s: Segment) =>
  [s.fuelL, s.timeMin, s.distanceNm].every((v) => v.length === s.altitudesFt.length && rising(v));

const climb = z
  .strictObject({
    ...segment,
    /** Above ISA, every started step of this many degrees adds `percent`. */
    isaStepC: positive,
    percent: positive,
    /** [up to pressure altitude ft, KIAS] */
    speedsKias: z.array(z.tuple([positive, positive])).min(1),
  })
  .refine(complete, 'climb table is incomplete or falls');

const descent = z
  .strictObject({ ...segment, speedKias: positive, rateFtPerMin: positive, rpm: positive, mpInHg: positive })
  .refine(complete, 'descent table is incomplete or falls');

const fuel = z.strictObject({
  page,
  taxiL: positive,
  /** The reserve of the manual's endurance and range graphs. */
  reserveMin: positive,
  reserveL: positive,
});

const endurance = z.strictObject({
  page,
  usableFuelL: positive,
  /** Keyed by the name of the power setting, [density altitude ft, hours]. */
  curves: z.record(
    z.string(),
    z
      .array(z.tuple([z.number().min(0), z.number().min(2).max(9)]))
      .min(2)
      .refine((points) => rising(points.map((p) => p[0])), 'density altitudes out of order'),
  ),
});

const entry = z
  .strictObject({
    profile: z.string().min(1),
    manual: z.string().min(1),
    massKg: positive,
    /** What the manual says flying without wheel fairings can cost. */
    fairingsLossPercent: positive,
    /** The manual says the fuel flow indication reads generally low. */
    lowFuelIndication: z.boolean(),
    power,
    trueAirspeed,
    densityAltitude,
    climb,
    descent,
    fuel,
    endurance,
  })
  .refine((e) => e.power.settings.every((s) => s.name in e.trueAirspeed.lines || s.name === 'MCP'), {
    message: 'a power setting has no airspeed line',
  })
  .refine((e) => e.power.settings.every((s) => s.name in e.endurance.curves), {
    message: 'a power setting has no endurance curve',
  });

export type Cruise = z.infer<typeof entry>;
export type PowerSetting = z.infer<typeof setting>;

export const parseCruise = (raw: unknown): Cruise[] => z.array(entry).min(1).parse(raw);
