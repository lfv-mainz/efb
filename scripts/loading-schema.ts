import { z } from 'zod';

const positive = z.number().positive();
// A fixed limit, or [mass, arm] points with straight lines between them.
const limit = z.union([positive, z.array(z.tuple([positive, positive])).min(2)]);
const arms = (value: z.infer<typeof limit>) => (typeof value === 'number' ? [value] : value.map(([, arm]) => arm));

const profile = z
  .strictObject({
    id: z.string().min(1),
    registrations: z.array(z.string().regex(/^D-[A-Z]{4}$/)).min(1),
    source: z.string().min(1),
    seatArmForeM: positive,
    seatArmAftM: positive,
    rearArmM: positive.optional(),
    seatMaxKg: positive.optional(),
    pilotMinKg: positive.optional(),
    baggageArmM: positive,
    maxBaggageKg: positive,
    fuelArmM: positive,
    fuelKgPerL: positive,
    usableFuelL: positive,
    secondTank: z.strictObject({ armM: positive, usableFuelL: positive }).optional(),
    cgForeM: limit,
    cgAftM: limit,
    maxLandingKg: positive,
    maxZeroFuelKg: positive.optional(),
    cautions: z.array(z.enum(['normalCategory', 'densityNotFromManual'])).optional(),
    emptyFromClubSheet: z.boolean().optional(),
    /** US gallons where the aircraft's gauges show them; the figures here stay in litres. */
    fuelUnit: z.enum(['l', 'gal']).optional(),
    /** Where the diagram starts, where not simply below the empty mass. */
    diagramFromKg: positive.optional(),
  })
  .refine((p) => Math.min(...arms(p.cgAftM)) > Math.min(...arms(p.cgForeM)) && p.seatArmAftM >= p.seatArmForeM, {
    message: 'fore and aft values are reversed',
  });

const profiles = z.array(profile).superRefine((list, context) => {
  const all = list.flatMap((p) => p.registrations);
  const twice = all.find((registration, index) => all.indexOf(registration) !== index);
  if (twice) context.addIssue({ code: 'custom', message: `${twice} is listed twice` });
});

export type LoadingProfile = z.infer<typeof profile>;

export const parseLoading = (raw: unknown): LoadingProfile[] => profiles.parse(raw);
