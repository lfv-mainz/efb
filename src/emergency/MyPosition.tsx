import { t } from '../i18n';
import { locale } from '../i18n/language';
import { useAddress } from './address';
import { aviation, type Fix, type Position } from './position';
import { fromAirfield } from './Surroundings';

function Coordinates({ latitude, longitude, accuracy }: Fix) {
  const words = t().emergency;
  const address = useAddress(latitude, longitude);
  const decimal = new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <>
      <p className="coordinates">
        <span>{aviation(latitude, 'NS', decimal)}</span>
        <span>{aviation(longitude, 'EW', decimal)}</span>
      </p>
      {address && <p className="address">{address}</p>}
      <p className="address">{fromAirfield(latitude, longitude)}</p>
      {/* Decimal degrees with a point, as rescue control centres and maps take them. */}
      <p className="hint">{`${latitude.toFixed(5)}, ${longitude.toFixed(5)} · ${words.accuracy(Math.round(accuracy))}`}</p>
      {address && <p className="hint">{words.addressSource}</p>}
      <p className="hint">{words.mapCredit}</p>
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
