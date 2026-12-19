import { Icon, type IconName } from '../navigation/Icon';

interface Props {
  icon: IconName;
  label: string;
  onClick: () => void;
}

/** A square icon button for the top bar, like the trash beside it; the label is for screen readers and on hover. */
export function TransferButton({ icon, label, onClick }: Props) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}>
      <Icon name={icon} />
    </button>
  );
}
