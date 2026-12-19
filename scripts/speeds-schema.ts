import { z } from 'zod';
import { bilingual } from './fields';

// Knots, or km/h where the manual uses that.
const knots = z.number().int().min(30).max(300);
// A speed as the sheet prints it: 68, 70–75, <90, >81 or min. 70.
const printed = z.string().regex(/^(<|>|min\. )?\d{2,3}(–\d{2,3})?$/);

const phase = z.enum([
  'rotate',
  'climb',
  'cleanUp',
  'levelOff',
  'joining',
  'downwind',
  'base',
  'turnFinal',
  'final',
  'goAround',
  'approach',
  'glide',
]);

const step = z.strictObject({
  phase,
  // Levelling off has a power setting but no speed on the sheets.
  kt: printed.optional(),
  flaps: z.string().min(1).optional(),
  note: z.enum(['windCorrection', 'windCorrectionMax5', 'byWeight', 'byWeightAndWind']).optional(),
});

// A stall speed as the manual prints it, or null where it gives none for that bank.
const banked = z.union([knots, z.string().regex(/^>\d{2,3}$/), z.null()]);
const rising = (speeds: (number | string | null)[]) => {
  const given = speeds.filter((s) => s !== null).map((s) => parseInt(String(s).replace('>', ''), 10));
  return given.every((speed, i) => i === 0 || speed >= given[i - 1]!);
};

const stall = z.strictObject({
  source: z.string().min(1),
  massKg: z.number().positive(),
  // The manual's figures are for the most forward centre of gravity.
  forwardCg: z.boolean().optional(),
  note: z.enum(['referenceOnly', 'fromGraph']).optional(),
  // By flap setting, clean first; speeds at 0, 30, 45 and 60 degrees of bank.
  rows: z
    .array(
      z.strictObject({
        flaps: z.string().min(1),
        speeds: z
          .tuple([knots, banked, banked, banked])
          .refine(rising, { message: 'stall speeds must rise with the bank' }),
      }),
    )
    .min(2),
});

// The club factsheets' procedures, in their order.
const procedure = z.enum([
  'engineStart',
  'takeoff',
  'shortTakeoff',
  'safeAltitude',
  'cruise',
  'downwind',
  'base',
  'final',
  'goAround',
  'touchAndGo',
]);

const sheet = z
  .strictObject({
    dataTypes: z.array(z.string().min(1)).min(1),
    source: z.string().min(1),
    // The flight school's pattern sheet, or the flight manual where there is none.
    basis: z.enum(['pattern', 'manual']).default('pattern'),
    unit: z.enum(['kt', 'km/h']).default('kt'),
    reference: z.strictObject({
      vx: z.union([knots, printed]),
      vy: knots,
      vfe: knots,
      vs0: knots,
      // Below: from the club factsheet where the pattern sheet has none.
      // With the first flap setting, where it differs from vfe.
      vfeTakeoff: knots.optional(),
      // A range from light to heavy where the manual gives one, so it may fall.
      va: z.union([knots, printed]).optional(),
      vno: knots.optional(),
      vne: knots.optional(),
      // Cirrus: highest speed for pulling the parachute.
      vpd: knots.optional(),
      vg: z.union([knots, printed]).optional(),
      vgTakeoff: knots.optional(),
      vref: knots.optional(),
    }),
    /** The club factsheet the further reference speeds and the procedures come from. */
    factsheet: z.string().min(1).optional(),
    procedures: z.array(z.strictObject({ name: procedure, steps: z.array(bilingual).min(1) })).optional(),
    remark: z.enum(['arcAboveStall', 'sampleManual', 'vneAtAltitude']).optional(),
    stall: stall.optional(),
    power: z.partialRecord(phase, z.string().min(1)),
    pattern: z.array(step).min(1),
  })
  .refine(
    (s) =>
      s.reference.vs0 < parseInt(String(s.reference.vx), 10) && parseInt(String(s.reference.vx), 10) <= s.reference.vy,
    {
      message: 'stall, best angle and best rate speeds are out of order',
    },
  )
  // Vs0 is the last row's straight stall; the A210 shows the start of its white arc instead.
  .refine(
    (s) => {
      const landing = s.stall?.rows.at(-1)?.speeds[0];
      return (
        landing === undefined ||
        (s.remark === 'arcAboveStall' ? landing < s.reference.vs0 : landing === s.reference.vs0)
      );
    },
    { message: 'the landing stall speed does not match Vs0' },
  );

export type Procedure = z.infer<typeof procedure>;
export type SpeedSheet = z.infer<typeof sheet>;

export function parseSpeeds(input: unknown): SpeedSheet[] {
  return z.array(sheet).parse(input);
}
