import { z } from 'zod';

const places = z
  .array(
    z.strictObject({
      name: z.string().min(1),
      icao: z
        .string()
        .regex(/^[A-Z]{4}$/)
        .optional(),
      lat: z.number().min(-90).max(90),
      lon: z.number().min(-180).max(180),
    }),
  )
  .min(1);

export type Places = z.infer<typeof places>;
export const parsePlaces = (raw: unknown): Places => places.parse(raw);
