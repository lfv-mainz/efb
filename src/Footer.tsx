import { t } from './i18n';
export function Footer() {
  return (
    <footer>
      <div>
        <p>{t().footer}</p>
        <p>
          <a href="#/info">Info & Impressum</a>
        </p>
      </div>
    </footer>
  );
}
