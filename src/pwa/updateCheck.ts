import { readStored, writeStored } from '../storage';

const KEY = 'efb.updateChecked.v1';

const parseDate = (raw: unknown): Date | null => {
  if (typeof raw !== 'string') return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const lastChecked = (): Date | null => readStored(KEY, parseDate);

export async function checkForUpdate(
  registration: Pick<ServiceWorkerRegistration, 'update'>,
  now: Date,
): Promise<void> {
  try {
    await registration.update();
    writeStored(KEY, now.toISOString());
  } catch (error) {
    console.warn('Update check failed', error);
  }
}
