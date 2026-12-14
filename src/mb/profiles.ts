import type { LoadingProfile } from '../../scripts/loading-schema';
import data from '../generated/loading.json';

// The build checked the file against the schema; the JSON import only loses the pair types.
export const profiles = data as unknown as LoadingProfile[];
