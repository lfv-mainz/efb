import { t } from './i18n';
export function Footer() {
  return (
    <footer>
      <div>
        <p>{t().footer}</p>
        <p>
          {/* The club's own; "Impressum" is what German law calls it, so it is not translated. */}
          <a href="https://edfz.de/impressum/" target="_blank" rel="noreferrer">
            Impressum
          </a>
        </p>
      </div>
    </footer>
  );
}
