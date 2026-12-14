import { z } from 'zod';

// Knots, or km/h where the manual uses that.
const knots = z.number().int().min(30).max(300);
// A speed as the sheet prints it: 68, 70–75, <90, >81 or min. 70.
const printed = z.string().regex(/^(<|>|min\. )?\d{2,3}(–\d{2,3})?$/);

const phase = z.enum(['rotate', 'climb', 'cleanUp', 'levelOff', 'joining', 'downwind', 'base', 'turnFinal', 'final', 'goAround', 'approach', 'glide']);

const step = z.strictObject({
  phase,
  // Levelling off has a power setting but no speed on the sheets.
  kt: printed.optional(),
  flaps: z.string().min(1).optional(),
  note: z.enum(['windCorrection', 'windCorrectionMax5', 'byWeight', 'byWeightAndWind']).optional(),
});

const sheet = z
  .strictObject({
    registrations: z.array(z.string()).min(1),
    source: z.string().min(1),
    // The flight school's pattern sheet, or the flight manual where there is none.
    basis: z.enum(['pattern', 'manual']).default('pattern'),
    unit: z.enum(['kt', 'km/h']).default('kt'),
    reference: z.strictObject({
      vx: z.union([knots, printed]), vy: knots, vfe: knots, vs0: knots, va: knots.optional(), vne: knots.optional(),
    }),
    remark: z.enum(['arcAboveStall', 'engineRpm', 'sampleManual', 'vneAtAltitude']).optional(),
    power: z.partialRecord(phase, z.string().min(1)),
    pattern: z.array(step).min(1),
  })
  .refine((s) => s.reference.vs0 < parseInt(String(s.reference.vx), 10) && parseInt(String(s.reference.vx), 10) <= s.reference.vy, {
    message: 'stall, best angle and best rate speeds are out of order',
  });

export type SpeedSheet = z.infer<typeof sheet>;

export function parseSpeeds(input: unknown): SpeedSheet[] {
  const sheets = z.array(sheet).parse(input);
  const all = sheets.flatMap((s) => s.registrations);
  if (new Set(all).size !== all.length) throw new Error('an aircraft is listed twice');
  return sheets;
}
