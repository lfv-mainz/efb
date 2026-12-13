import { fleet } from '../aircraft/fleet';
import stations from '../generated/stations.json';
import { useHidden } from '../useHidden';

interface Option {
  id: string;
  label: string;
}

interface Props {
  title: string;
  storageKey: string;
  options: Option[];
}

function Choices({ title, storageKey, options }: Props) {
  const { hidden, toggle } = useHidden(storageKey);
  return (
    <section aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {options.map(({ id, label }) => (
          <li key={id}>
            <label className="row">
              <input type="checkbox" checked={!hidden.includes(id)} onChange={() => toggle(id)} />
              {label}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SettingsScreen() {
  return (
    <>
      <h1>Einstellungen</h1>
      <p className="hint">Gilt nur auf diesem Gerät.</p>
      <Choices
        title="Flugzeuge"
        storageKey="efb.hidden.v1"
        options={fleet.map((a) => ({ id: a.registration, label: `${a.registration} ${a.type}` }))}
      />
      <Choices
        title="METAR-Stationen"
        storageKey="efb.hiddenStations.v1"
        options={stations.map((s) => ({ id: s.id, label: `${s.name} (${s.id})` }))}
      />
    </>
  );
}
