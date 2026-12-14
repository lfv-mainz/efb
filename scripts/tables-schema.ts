import { z } from 'zod';
import { rising } from './rising';

const positive = z.number().positive();
const some = z.number().min(0);
const byAltitude = (rows: { altitudeFt: number }[]) => rising(rows.map((r) => r.altitudeFt));
const byFirst = (rows: number[][]) => rising(rows.map((r) => r[0]!));

const common = {
  profile: z.string().min(1),
  manual: z.string().min(1),
  pages: z.string().regex(/^5-\d+/),
  massKg: positive,
};

// rpm, manifold pressure, then %power, KTAS and US gal/h at ISA-30, ISA and ISA+30.
const row = z.tuple([
  positive,
  positive,
  positive,
  positive,
  positive,
  positive,
  positive,
  positive,
  positive,
  positive,
  positive,
]);

// [altitude ft, minutes, US gal, NM] from sea level, and what to add for every started 10 °C above ISA.
const climbing = {
  climb: z
    .array(z.tuple([some, some, some, some]))
    .min(2)
    .refine(byFirst, 'altitudes out of order'),
  climbPercent: positive.default(10),
  climbRemark: z.enum(['readFromGraph']).optional(),
};

const table = z.strictObject({
  ...common,
  kind: z.literal('table'),
  taxiGal: positive,
  cruise: z
    .array(z.strictObject({ altitudeFt: some, rows: z.array(row).min(2) }))
    .min(2)
    .refine(byAltitude, 'altitudes out of order'),
  ...climbing,
});

const fixed = z.strictObject({
  ...common,
  kind: z.literal('fixed'),
  settings: z.array(z.strictObject({ name: z.string(), rpm: positive, kmh: positive, lph: positive })).min(1),
});

const block = z
  .strictObject({
    altitudeFt: some,
    isa: z.array(z.number()).min(1),
    rpm: z.array(positive).min(1),
    ktas: z.tuple([positive, positive]),
  })
  .refine((b) => b.isa.length === b.rpm.length, 'one rpm for each temperature')
  .refine((b) => rising(b.isa), 'temperatures out of order');

const byRpm = z.strictObject({
  ...common,
  climb: climbing.climb.optional(),
  climbPercent: climbing.climbPercent,
  climbRemark: climbing.climbRemark,
  kind: z.literal('rpm'),
  settings: z
    .array(
      z.strictObject({
        name: z.string(),
        gph: positive,
        blocks: z.array(block).min(2).refine(byAltitude, 'altitudes out of order'),
      }),
    )
    .min(1),
});

const byFlow = z.strictObject({
  ...common,
  kind: z.literal('flow'),
  usableFuelL: positive,
  remark: z.enum(['sampleManual']),
  rpm: positive,
  flows: z.array(positive).min(1),
  blocks: z
    .array(
      z.strictObject({
        altitudeFt: some,
        rows: z
          .array(z.tuple([positive, positive, positive]))
          .min(2)
          .refine(byFirst, 'flows out of order'),
      }),
    )
    .min(2)
    .refine(byAltitude, 'altitudes out of order'),
});

// rpm, manifold pressure, then %power, l/h and km/h at each of the three temperatures, as printed.
const byPressure = z.strictObject({
  ...common,
  // A supplement counts its own pages.
  pages: z.string().regex(/^\d+$/),
  kind: z.literal('map'),
  taxiL: positive,
  deviationsC: z.tuple([z.number(), z.number(), z.number()]).refine(rising, 'temperatures out of order'),
  cruise: z
    .array(z.strictObject({ altitudeFt: some, rows: z.array(row).min(2) }))
    .min(2)
    .refine(byAltitude, 'altitudes out of order'),
});

const entry = z.discriminatedUnion('kind', [table, fixed, byRpm, byFlow, byPressure]);

export type CruiseTables = z.infer<typeof table>;
export type FixedCruise = z.infer<typeof fixed>;
export type RpmCruise = z.infer<typeof byRpm>;
export type FlowCruise = z.infer<typeof byFlow>;
export type MapCruise = z.infer<typeof byPressure>;
export type Simple = z.infer<typeof entry>;

export function parseTables(input: unknown): Simple[] {
  return z.array(entry).parse(input);
}
