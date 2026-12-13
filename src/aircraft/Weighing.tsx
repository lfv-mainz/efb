import type { Aircraft } from './fleet';

const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 3 });
const date = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

export function Weighing({ weighing }: { weighing: Aircraft['weighing'] }) {
  if (!weighing) return <p>Noch keine Wägedaten hinterlegt</p>;
  const rows = [
    ['Leermasse', `${number.format(weighing.emptyMassKg)} kg`],
    ['Hebelarm Leermasse', `${number.format(weighing.armM)} m`],
    ['Max. Startmasse', `${number.format(weighing.maxTakeoffKg)} kg`],
  ];
  return (
    <section aria-label="Wägedaten">
      <dl className="readings">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="hint">
        Wägung vom {date.format(new Date(weighing.date))}. Maßgeblich ist der aktuelle Wägebericht.
      </p>
    </section>
  );
}
