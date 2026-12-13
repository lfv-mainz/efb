import { useState } from 'react';
import { t } from '../i18n';
import { locale } from '../i18n/language';
import { readStored, writeStored } from '../storage';
import { useAddress } from './address';
import { aviation, type Fix, type Position } from './position';
import { fromAirfield } from './Surroundings';

const ALLOWED_KEY = 'efb.address.v1';

function Coordinates({ latitude, longitude, accuracy, ageMin, stale }: Fix & { ageMin: number; stale: boolean }) {
  const words = t().emergency;
  // The position leaves the device only once the pilot has said so.
  const [allowed, setAllowed] = useState(() => readStored(ALLOWED_KEY, (raw) => raw === true) === true);
  const address = useAddress(latitude, longitude, allowed);
  const allow = () => {
    writeStored(ALLOWED_KEY, true);
    setAllowed(true);
  };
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
            <button type="button" className="action wide" onClick={allow}>
              {words.lookUp}
            </button>
          </div>
        </>
      )}
      <p className="hint">{address ? words.addressSource : words.mapCredit}</p>
    </>
  );
}

export function MyPosition({ position, retry }: { position: Position; retry: () => void }) {
  const words = t().emergency;
  if (position.state === 'found') return <Coordinates {...position} />;
  if (position.state === 'locating') return <p role="status">{words.locating}</p>;
  return (
    <>
      <p role="status">{words.noPosition}</p>
      <div className="buttons stacked">
        <button type="button" className="action wide" onClick={retry}>
          {words.again}
        </button>
      </div>
    </>
  );
}
