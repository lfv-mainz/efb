import { z } from 'zod';
import { bilingual, link, personName } from './fields';

const titledLink = z.strictObject({
  title: z.string().min(1),
  short: z.string().min(1).max(12),
  icon: z.enum(['calendar', 'form', 'weather', 'aircraft', 'gauge', 'noise', 'clock', 'map']),
  url: link,
});

const call = z.strictObject({
  label: z.string().min(1),
  short: z.string().min(1).max(8),
  number: z.string().regex(/^(112|\+[\d ]+)$/),
});
const emergency = z.strictObject({
  calls: z.array(call),
  /** Only of interest after a flight plan was filed. */
  flightPlan: z.array(call),
  codes: z.array(z.strictObject({ label: z.string().min(1), value: z.string().min(1) })),
});

const contacts = z.strictObject({
  emergency,
  groups: z.array(
    z.strictObject({
      title: z.string().min(1),
      stand: z.iso.date(),
      entries: z.array(z.strictObject({ role: z.string().min(1), names: z.array(personName).min(1) })),
    }),
  ),
});

const rules = z.strictObject({
  title: bilingual,
  items: z.array(bilingual).min(1),
  /** Where the lines come from, and the date of that document. */
  source: bilingual,
  url: link.optional(),
});

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const season = z.strictObject({ open: time, staffedFrom: time, staffedTo: time, latest: time.optional() });
const hours = z.strictObject({
  summer: season,
  winter: season,
  special: z.array(
    z.strictObject({
      name: bilingual,
      status: z.enum(['closed', 'ppr']),
      /** Month and day, every year. */
      dates: z.array(z.string().regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/)).min(1),
    }),
  ),
});

const airport = z.strictObject({
  address: z.string().min(1),
  phones: z
    .array(
      z.strictObject({
        label: z.string().min(1),
        short: z.string().min(1).max(11),
        number: z.string().regex(/^\+[\d -]+$/),
        /** Also listed on the emergency page. */
        emergency: z.boolean().optional(),
      }),
    )
    .refine((phones) => phones.some((p) => p.emergency), 'no phone is marked for the emergency page'),
  hours,
  online: z.array(titledLink),
  briefing: z.array(titledLink),
  /** Flying without a tower (Betriebsleitung). Nothing about access to the buildings: public. */
  fob: z.array(rules),
});

const stations = z.array(z.strictObject({ id: z.string().regex(/^[A-Z]{4}$/), name: z.string().min(1) })).min(1);

export type Contacts = z.infer<typeof contacts>;
export type Airport = z.infer<typeof airport>;

export const parseContacts = (raw: unknown): Contacts => contacts.parse(raw);
export const parseAirport = (raw: unknown): Airport => airport.parse(raw);
export const parseStations = (raw: unknown): z.infer<typeof stations> => stations.parse(raw);
