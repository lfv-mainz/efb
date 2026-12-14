import type { ReactNode } from 'react';
import { t } from '../i18n';
import { locale } from '../i18n/language';
import { useAddress } from './address';
import { useAddressConsent } from './addressConsent';
import { aviation, type Fix, type Position } from './position';
import { fromAirfield } from './Surroundings';

type Found = Fix & { ageMin: number; stale: boolean };

function Coordinates({ latitude, longitude, accuracy, ageMin, stale, children }: Found & { children: ReactNode }) {
  const words = t().emergency;
  // The position leaves the device only once the pilot has said so.
  const [allowed, setAllowed] = useAddressConsent();
  const address = useAddress(latitude, longitude, allowed);
  const decimal = new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <>
      {stale && (
        <p className="notice" role="alert">
          {words.oldPosition(ageMin)}
        </p>
      )}
      <p className="coordinates">
        <span>{aviation(latitude, 'NS', decimal)}</span>
        <span>{aviation(longitude, 'EW', decimal)}</span>
      </p>
      {address && <p className="address">{address}</p>}
      <p className="address">{fromAirfield(latitude, longitude)}</p>
      {/* Decimal degrees with a point, as rescue control centres and maps take them. */}
      <p className="hint">{`${latitude.toFixed(5)}, ${longitude.toFixed(5)} · ${words.accuracy(Math.round(accuracy))}`}</p>
      {!allowed && (
        <>
          <p className="hint">{words.askAddress}</p>
          <div className="buttons stacked">
            <button type="button" className="action wide" onClick={() => setAllowed(true)}>
              {words.lookUp}
            </button>
          </div>
        </>
      )}
      {children}
      <p className="hint">{address ? words.addressSource : words.mapCredit}</p>
    </>
  );
}

interface Props {
  position: Position;
  retry: () => void;
  /** The call buttons: shown after the position, above the map credit. */
  children: ReactNode;
}

export function MyPosition({ position, retry, children }: Props) {
  const words = t().emergency;
  if (position.state === 'found') return <Coordinates {...position}>{children}</Coordinates>;
  if (position.state === 'locating') {
    return (
      <>
        <p role="status">{words.locating}</p>
        {children}
      </>
    );
  }
  return (
    <>
      <p role="status">{words.noPosition}</p>
      <div className="buttons stacked">
        <button type="button" className="action wide" onClick={retry}>
          {words.again}
        </button>
      </div>
      {children}
    </>
  );
}
