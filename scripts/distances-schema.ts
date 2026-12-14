import { z } from 'zod';
import { rising } from './rising';

const positive = z.number().positive();
const ascending = z.array(z.number()).min(2).refine(rising, 'values out of order');
const supplement = z.strictObject({ percent: z.number().min(0), of: z.enum(['roll', 'all']) });

const rules = {
  /** [headwind kt, factor], starting at no wind; beyond the last point no further credit. */
  headwind: z
    .array(z.tuple([z.number().min(0), positive]))
    .min(1)
    .refine((points) => rising(points.map(([kt]) => kt)), 'wind speeds out of order'),
  tailwind: z.strictObject({ percentPer2Kt: positive, maxKt: positive }).nullable(),
  grass: supplement,
  wetGrass: supplement,
  wetPaved: supplement,
};

const cells = z.array(z.array(positive.nullable())).min(2);
const masses = z
  .array(z.strictObject({ kg: positive, roll: cells, total: cells }))
  .min(1)
  .refine((list) => rising(list.map((m) => m.kg)), 'masses out of order');
const table = z.strictObject({
  ...rules,
  kind: z.literal('table'),
  temperature: z.enum(['oat', 'isaDeviation']),
  tempsC: ascending,
  altitudesFt: ascending,
  masses,
  // Where the manual prints dry grass in its own columns instead of a supplement.
  grassTable: masses.optional(),
});

const factors = z.strictObject({
  ...rules,
  kind: z.literal('factors'),
  massesKg: ascending,
  roll: z.array(positive).min(2),
  total: z.array(positive).min(2),
  percentPer1000Ft: positive,
  percentPerC: positive,
});

const distance = z.discriminatedUnion('kind', [table, factors]);

const entry = z
  .strictObject({
    profiles: z.array(z.string().min(1)).min(1),
    manual: z.string().min(1),
    remark: z.enum(['airConditioner', 'sampleManual', 'readFromGraphs']).optional(),
    pages: z.string().regex(/^5-\d+/),
    unit: z.enum(['m', 'ft']),
    crosswindLimitKt: positive,
    takeoff: distance.nullable(),
    landing: distance,
  })
  .superRefine((data, context) => {
    for (const d of [data.takeoff, data.landing]) {
      if (!d) continue;
      const complete =
        d.kind === 'factors'
          ? d.roll.length === d.massesKg.length && d.total.length === d.massesKg.length
          : [...d.masses, ...(d.grassTable ?? [])].every((m) =>
              [m.roll, m.total].every(
                (rows) => rows.length === d.altitudesFt.length && rows.every((r) => r.length === d.tempsC.length),
              ),
            );
      if (!complete) context.addIssue({ code: 'custom', message: `${data.profiles[0]}: table shape` });
    }
  });

export type DistanceEntry = z.infer<typeof entry>;
export type DistanceData = z.infer<typeof distance>;
export type TableData = z.infer<typeof table>;

export const parseDistances = (input: unknown): DistanceEntry[] => z.array(entry).parse(input);
