export const DISCLAIMER =
  'Alle Daten und Ergebnisse sind nur Schätzwerte und nicht für die Flugplanung geeignet. ' +
  'Maßgeblich sind das Flughandbuch und die amtlichen Quellen.';

export function Disclaimer({ onAccept }: { onAccept: () => void }) {
  return (
    <main className="disclaimer">
      <h1>Hinweis</h1>
      <p>{DISCLAIMER}</p>
      <button type="button" onClick={onAccept}>
        Verstanden
      </button>
    </main>
  );
}
