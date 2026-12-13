import { z } from 'zod';
import { readStored, writeStored } from '../storage';

const KEY = 'efb.metar.v1';
const TIMEOUT_MS = 10_000;
// Set by the deploy job to the data branch on GitHub. Locally: public/metar.json.
const METAR_URL: string = import.meta.env.VITE_METAR_URL || `${import.meta.env.BASE_URL}metar.json`;

const schema = z.object({
  fetchedAt: z.iso.datetime(),
  reports: z.array(
    z.object({ station: z.string(), raw: z.string(), observedAt: z.iso.datetime() }),
  ),
});

export type MetarFile = z.infer<typeof schema>;

export async function fetchMetar(fetcher: typeof fetch = fetch): Promise<MetarFile> {
  const response = await fetcher(METAR_URL, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`METAR request failed with HTTP ${response.status}`);
  return schema.parse(await response.json());
}

export const loadMetar = (): MetarFile | null =>
  readStored(KEY, (raw) => schema.safeParse(raw).data ?? null);

export const saveMetar = (file: MetarFile): void => writeStored(KEY, file);
