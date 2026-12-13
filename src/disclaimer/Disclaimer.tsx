import { t } from '../i18n';

export function Disclaimer({ onAccept }: { onAccept: () => void }) {
  const words = t().disclaimer;
  return (
    <main className="disclaimer">
      <h1>{words.title}</h1>
      <p>{words.text}</p>
      <button type="button" onClick={onAccept}>
        {words.accept}
      </button>
    </main>
  );
}
