import { z } from 'zod';
import { link, personName } from './fields';

const weighing = z
  .strictObject({
    date: z.iso.date(),
    emptyMassKg: z.number().positive(),
    // Metres from the datum. The upper bound catches values entered in centimetres.
    armM: z.number().positive().max(10),
    // A second value in the documents that is still unresolved; the rear limit is checked with it too.
    filedArmM: z.number().positive().max(10).optional(),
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
  weighing: weighing.nullable(),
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
