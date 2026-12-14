import { t } from '../i18n';
import { Icon } from '../navigation/Icon';
import { IntoTitle } from './IntoTitle';

/** Empties the page's entries; sits beside the callsign, in the place AircraftTitle offers. */
export function ClearButton({ into, onClear }: { into: HTMLElement | null; onClear: () => void }) {
  return (
    <IntoTitle into={into}>
      <button type="button" className="clear" onClick={onClear} aria-label={t().mb.clear} title={t().mb.clear}>
        <Icon name="trash" />
      </button>
    </IntoTitle>
  );
}
