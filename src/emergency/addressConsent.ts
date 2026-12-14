import { useStored } from '../useStored';

const parse = (raw: unknown) => (typeof raw === 'boolean' ? raw : null);

/** Whether the position may be sent to OpenStreetMap for the street address. */
export const useAddressConsent = () => useStored('efb.address.v1', parse, false);
