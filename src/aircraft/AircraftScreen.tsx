import { AircraftDetail } from './AircraftDetail';
import { AircraftList } from './AircraftList';
import { fleet } from './fleet';

// Phones show the list or one aircraft. Wide screens show both side by side (see styles.css).
export function AircraftScreen({ registration }: { registration?: string }) {
  return (
    <div className="split" data-selected={registration ? 'yes' : 'no'}>
      <div className="split-list">
        <AircraftList aircraft={fleet} selected={registration} />
      </div>
      <div className="split-detail">
        {registration ? (
          <AircraftDetail aircraft={fleet.find((a) => a.registration === registration)} />
        ) : (
          <p className="hint">Flugzeug auswählen</p>
        )}
      </div>
    </div>
  );
}
