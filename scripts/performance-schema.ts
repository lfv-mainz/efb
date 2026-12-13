import { z } from 'zod';

const metres = z.number().positive();
const axis = z.array(z.number()).min(2);
const table = z.array(z.array(metres)).min(2);

const graph = z.strictObject({
  byPressureAltitude: table,
  byMass: table,
  headwind: table,
  tailwind: table,
  rollAndDistance: z.array(z.tuple([metres, metres])).min(2),
});

const runway = z.strictObject({
  id: z.string().min(1),
  label: z.string().min(1),
  headingDeg: z.number().min(0).max(360),
  lengthM: metres,
  elevationFt: z.number(),
});

const ascending = (values: number[]) => values.every((v, i) => i === 0 || v > values[i - 1]!);

const performance = z
  .strictObject({
    tempsC: axis,
    pressureAltitudesFt: axis,
    massesKg: axis,
    headwindKt: axis,
    tailwindKt: axis,
    crosswindLimitKt: metres,
    speedsKias: z.strictObject({ liftOff: metres, takeoffAt15m: metres, approach: metres, touchdown: metres }),
    charts: z.array(
      z.strictObject({ profiles: z.array(z.string().min(1)).min(1), takeoff: graph, landing: graph }),
    ),
    runways: z.array(runway).min(1),
  })
  .superRefine((data, context) => {
    const fail = (message: string) => context.addIssue({ code: 'custom', message });
    for (const chart of data.charts) {
      for (const [kind, g] of [['takeoff', chart.takeoff], ['landing', chart.landing]] as const) {
        const where = `${chart.profiles[0]} ${kind}`;
        const rows = [
          ['byPressureAltitude', g.byPressureAltitude, data.tempsC],
          ['byMass', g.byMass, data.massesKg],
          ['headwind', g.headwind, data.headwindKt],
          ['tailwind', g.tailwind, data.tailwindKt],
        ] as const;
        for (const [name, lines, columns] of rows) {
          if (lines.some((line) => line.length !== columns.length)) fail(`${where}: ${name} row length`);
          // The lines of a graph never cross, so their first values must rise.
          if (!ascending(lines.map((line) => line[0]!))) fail(`${where}: ${name} rows out of order`);
        }
        if (g.byPressureAltitude.length !== data.pressureAltitudesFt.length) fail(`${where}: altitude rows`);
        if (!ascending(g.rollAndDistance.map(([roll]) => roll))) fail(`${where}: rollAndDistance order`);
      }
    }
  });

export type Performance = z.infer<typeof performance>;
export type Graph = z.infer<typeof graph>;
export type Runway = z.infer<typeof runway>;

export const parsePerformance = (raw: unknown): Performance => performance.parse(raw);
