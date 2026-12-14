import { t } from './i18n';
export function Footer() {
  return (
    <footer>
      <div>
        <p>{t().footer}</p>
        <p>
          {/* The club's own pages, under the names German law gives them, so they are not translated. */}
          <a href="https://edfz.de/impressum/" target="_blank" rel="noreferrer">
            Impressum
          </a>{' '}
          <a href="https://edfz.de/datenschutz/" target="_blank" rel="noreferrer">
            Datenschutz
          </a>
        </p>
      </div>
    </footer>
  );
}
