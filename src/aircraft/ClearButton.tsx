import { t } from '../i18n';
import { Icon } from '../navigation/Icon';
import { IntoTitle } from './IntoTitle';

interface Props {
  into: HTMLElement | null;
  onClear: () => void;
  /** What is emptied, where it is more than the page's own fields. */
  label?: string;
}

/** Empties the page's entries; sits beside the callsign, in the place AircraftTitle offers. */
export function ClearButton({ into, onClear, label = t().mb.clear }: Props) {
  return (
    <IntoTitle into={into}>
      <button type="button" className="clear" onClick={onClear} aria-label={label} title={label}>
        <Icon name="trash" />
      </button>
    </IntoTitle>
  );
}
