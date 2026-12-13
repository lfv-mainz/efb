import { z } from 'zod';

const positive = z.number().positive();

const profile = z
  .strictObject({
    id: z.string().min(1),
    registrations: z.array(z.string().regex(/^D-[A-Z]{4}$/)).min(1),
    source: z.string().min(1),
    seatArmForeM: positive,
    seatArmAftM: positive,
    baggageArmM: positive,
    maxBaggageKg: positive,
    fuelArmM: positive,
    fuelKgPerL: positive,
    usableFuelL: positive,
    cgForeM: positive,
    cgAftM: positive,
    maxLandingKg: positive,
  })
  .refine((p) => p.cgAftM > p.cgForeM && p.seatArmAftM >= p.seatArmForeM, {
    message: 'fore and aft values are reversed',
  });

const profiles = z.array(profile).superRefine((list, context) => {
  const all = list.flatMap((p) => p.registrations);
  const twice = all.find((registration, index) => all.indexOf(registration) !== index);
  if (twice) context.addIssue({ code: 'custom', message: `${twice} is listed twice` });
});

export type LoadingProfile = z.infer<typeof profile>;

export const parseLoading = (raw: unknown): LoadingProfile[] => profiles.parse(raw);
