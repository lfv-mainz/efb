import type { Aircraft } from './fleet';
import { useHidden } from '../useHidden';

const GROUPS = [
  { category: 'motor', title: 'Motorflugzeuge' },
  { category: 'ul', title: 'Ultraleicht' },
] as const;

interface Props {
  aircraft: Aircraft[];
  selected?: string;
}

export function AircraftList({ aircraft, selected }: Props) {
  const { hidden } = useHidden('efb.hidden.v1');
  const listed = aircraft
    .filter((a) => !hidden.includes(a.registration))
    .toSorted((a, b) => a.registration.localeCompare(b.registration));

  return (
    <>
      <h1>Flugzeuge</h1>
      {listed.length === 0 && <p>Keine Flugzeuge ausgewählt</p>}
      {GROUPS.map(({ category, title }) => {
        const members = listed.filter((a) => a.category === category);
        return members.length === 0 ? null : (
          <section key={category} aria-label={title}>
            <h2>{title}</h2>
            <ul>
              {members.map((a) => (
                <li key={a.registration}>
                  <a
                    className="row"
                    href={`#/flugzeuge/${a.registration}`}
                    aria-current={a.registration === selected ? 'page' : undefined}
                  >
                    <span className="callsign">{a.registration}</span>
                    <span className="type">{a.type}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
