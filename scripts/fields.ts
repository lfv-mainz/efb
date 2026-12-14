import { z } from 'zod';

const CLOUD_HOST = 'lfv-mainz.cloud';

const isPublicShare = (url: URL) => url.hostname === CLOUD_HOST && url.pathname.includes('/s/');

export const link = z
  .url({ protocol: /^https$/ })
  .refine((value) => !URL.canParse(value) || !isPublicShare(new URL(value)), {
    message: 'public share links of the club cloud are not allowed',
  });

// Names only: phone numbers and addresses of members must not end up in the public repository.
export const personName = z
  .string()
  .min(1)
  .regex(/^[^0-9@]+$/, 'names only, no phone numbers or e-mail addresses');

/** A sentence in both languages of the app. */
export const bilingual = z.strictObject({ de: z.string().min(1), en: z.string().min(1) });
