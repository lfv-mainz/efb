import { t } from '../i18n';
import { OTHER, runways } from './runway';

export function RunwayButtons({ current, onChoose }: { current: string; onChoose: (id: string) => void }) {
  return (
    <div className="runways" role="group" aria-label={t().tl.runwayGroup}>
      {runways.map((r) => (
        <button key={r.id} type="button" aria-pressed={r.id === current} onClick={() => onChoose(r.id)}>
          {t().tl.runway(r.id)}
        </button>
      ))}
      <button
        type="button"
        aria-pressed={current === OTHER}
        aria-label={t().tl.otherRunway}
        onClick={() => onChoose(OTHER)}
      >
        {t().tl.other}
      </button>
    </div>
  );
}
