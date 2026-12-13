import type { ReactNode } from 'react';

export function Footer({ updateStatus }: { updateStatus?: ReactNode }) {
  return (
    <footer>
      <div>
        <p>
          <strong>Nur zur Abschätzung.</strong>
        </p>
        <p>
          Haftungsausschluss: Alle Angaben ohne Gewähr und nicht für die Flugplanung bestimmt. Keine
          Haftung für Richtigkeit, Vollständigkeit und Aktualität. Die Nutzung erfolgt auf eigene
          Verantwortung. Maßgeblich sind das Flughandbuch und die amtlichen Quellen.
        </p>
        {updateStatus}
      </div>
    </footer>
  );
}
