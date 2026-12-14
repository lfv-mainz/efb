import { z } from 'zod';
import { bilingual, link, personName } from './fields';

const weighing = z
  .strictObject({
    date: z.iso.date(),
    emptyMassKg: z.number().positive(),
    // Metres from the datum. The upper bound catches values entered in centimetres.
    armM: z.number().positive().max(10),
    maxTakeoffKg: z.number().positive(),
  })
  .refine((value) => value.emptyMassKg < value.maxTakeoffKg, {
    message: 'empty mass must be below maximum take-off mass',
  });

const aircraft = z.strictObject({
  registration: z.string().regex(/^D-([A-Z]{4}|\d{4})$/),
  type: z.string().min(1),
  category: z.enum(['motor', 'ul']),
  documentsUrl: link.nullable(),
  websiteUrl: link.nullable(),
  pate: personName.nullable(),
  engine: z.string().min(1),
  /** The one to fill; the flight manual names what else is approved. */
  fuel: z.string().min(1),
  oil: z.string().min(1).nullable(),
  /** What to watch when refuelling or topping up oil. */
  servicingNotes: z.array(bilingual).optional(),
  /** Which figures apply: the id in the loading, distance, cruise and speed files. */
  dataType: z.string().min(1),
  weighing: weighing.nullable(),
  /** Keeps an aircraft's M&B, distances, performance and speeds off the pages, whatever data there is. */
  withoutFigures: z.boolean().optional(),
});

export type Aircraft = z.infer<typeof aircraft>;

function parseEntry(raw: unknown, index: number): Aircraft {
  const result = aircraft.safeParse(raw);
  if (result.success) return result.data;
  const name = (raw as { registration?: unknown } | null)?.registration ?? `entry ${index + 1}`;
  throw new Error(`Invalid aircraft ${String(name)}: ${z.prettifyError(result.error)}`);
}

export function parseFleet(raw: unknown): Aircraft[] {
  const fleet = z.array(z.unknown()).min(1).parse(raw).map(parseEntry);
  const duplicate = fleet.find(
    (entry, index) => fleet.findIndex((other) => other.registration === entry.registration) !== index,
  );
  if (duplicate) throw new Error(`Duplicate aircraft ${duplicate.registration}`);
  return fleet.toSorted((a, b) => a.registration.localeCompare(b.registration));
}
