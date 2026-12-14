import { useStored } from '../useStored';

const parse = (raw: unknown) => (typeof raw === 'boolean' ? raw : null);

/** Whether the position is sent to OpenStreetMap for the street address. On unless switched off. */
export const useAddressConsent = () => useStored('efb.address.v1', parse, true);
