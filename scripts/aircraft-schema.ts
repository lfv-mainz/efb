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

// ICAO Doc 4444, Appendix 2: the indicators each part of the flight plan allows.
const COM_NAV = /^(N|(S|A|B|C|D|E[123]|F|G|H|I|J[1-7]|K|L|M[123]|O|P[1-9]|R|T|U|V|W|X|Y|Z)+)$/;
const SURVEILLANCE = /^(N|(A|C|E|H|I|L|P|S|X|B[12]|U[12]|V[12]|D1|G1)+)$/;
const PBN = /^(A1|B[1-6]|C[1-4]|D[1-4]|L1|O[1-4]|S[12]|T[12]){1,8}$/;

/** Flight plan item 10 as fitted to this aircraft, and item 18 PBN/ where it may fly RNAV. */
const equipment = z
  .strictObject({
    codes: z.string().regex(COM_NAV).describe('Item 10a, e.g. SGY: S = VHF, VOR and ILS; G = GNSS; Y = 8.33 kHz'),
    surveillance: z.string().regex(SURVEILLANCE).describe('Item 10b, e.g. S (Mode S) or EB1 (with ADS-B Out)'),
    pbn: z.string().regex(PBN).describe('Item 18 PBN/, e.g. B2D2S1; only with R in the codes').optional(),
  })
  // R in item 10a says "PBN approved", and then item 18 must say which.
  .refine((e) => e.codes.includes('R') === (e.pbn !== undefined), 'R in the codes and pbn go together');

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
  /** Liquid-cooled engines only. */
  coolant: z.string().min(1).optional(),
  /** What to watch when refuelling or topping up oil. */
  servicingNotes: z.array(bilingual).optional(),
  /** Which figures apply: the id in the loading, distance, cruise and speed files. */
  dataType: z.string().min(1),
  /** From the data type: the ICAO Doc 8643 designator, as in the flight plan. */
  icaoType: z.string().regex(/^[A-Z][A-Z0-9]{1,3}$/),
  /** From the data type: service ceiling in feet and best glide ratio, from the flight manual. */
  serviceCeilingFt: z.number().int().positive().optional(),
  glideRatio: z.number().positive().optional(),
  /** Colour and markings as in flight plan item 19 A/, e.g. "WHITE BLUE". */
  colours: z
    .string()
    .regex(/^[A-Z][A-Z ]*$/)
    .describe('Colour and markings, flight plan item 19 A/, in capitals, e.g. WHITE BLUE')
    .optional(),
  equipment: equipment.optional(),
  weighing: weighing.nullable(),
  /** Keeps an aircraft's M&B, distances, performance and speeds off the pages, whatever data there is. */
  withoutFigures: z.boolean().optional(),
});

export type Aircraft = z.infer<typeof aircraft>;

/** An entry as written in data/fleet/aircraft.yaml: what comes from the data type is added later. */
export const aircraftEntry = aircraft.omit({ icaoType: true, serviceCeilingFt: true, glideRatio: true });

export const AIRCRAFT_SCHEMA = 'data/fleet/aircraft.schema.json';

/** The JSON Schema editors read to check aircraft.yaml while typing; data.test keeps it current. */
export const aircraftFileSchema = () => z.toJSONSchema(z.array(aircraftEntry), { io: 'input', unrepresentable: 'any' });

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
