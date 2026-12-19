import { z } from 'zod';
import { rising } from './rising';

const positive = z.number().positive();
// A fixed limit, or [mass, arm] points with straight lines between them.
const limit = z.union([
  positive,
  z
    .array(z.tuple([positive, positive]))
    .min(2)
    .refine((points) => rising(points.map(([mass]) => mass)), 'masses out of order'),
]);
const arms = (value: z.infer<typeof limit>) => (typeof value === 'number' ? [value] : value.map(([, arm]) => arm));

const profile = z
  .strictObject({
    id: z.string().min(1),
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
    /** What the tanks hold, the unusable fuel included. */
    tankL: positive.optional(),
    /** Usable when filled to the tabs (Cirrus). */
    tabsL: positive.optional(),
    /** Fuel burnt on the ground before take-off. */
    taxiL: positive,
    secondTank: z.strictObject({ armM: positive, usableFuelL: positive }).optional(),
    cgForeM: limit,
    cgAftM: limit,
    maxLandingKg: positive,
    maxZeroFuelKg: positive.optional(),
    cautions: z.array(z.enum(['normalCategory', 'densityNotFromManual'])).optional(),
    /** US gallons where the aircraft's gauges show them; the figures here stay in litres. */
    fuelUnit: z.enum(['l', 'gal']).optional(),
    /** Where the diagram starts, where not simply below the empty mass. */
    diagramFromKg: positive.optional(),
  })
  .refine((p) => !p.tankL || p.tankL > p.usableFuelL + (p.secondTank?.usableFuelL ?? 0), {
    message: 'the tanks hold less than the usable fuel',
  })
  .refine((p) => Math.min(...arms(p.cgAftM)) > Math.min(...arms(p.cgForeM)) && p.seatArmAftM >= p.seatArmForeM, {
    message: 'fore and aft values are reversed',
  });

const profiles = z.array(profile);

export type LoadingProfile = z.infer<typeof profile>;

export const parseLoading = (raw: unknown): LoadingProfile[] => profiles.parse(raw);
