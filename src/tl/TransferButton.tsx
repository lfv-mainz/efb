import { Icon, type IconName } from '../navigation/Icon';

interface Props {
  icon: IconName;
  short: string;
  title: string;
  onClick: () => void;
}

export function TransferButton({ icon, short, title, onClick }: Props) {
  return (
    <button type="button" className="action tile" onClick={onClick} aria-label={title} title={title}>
      <Icon name={icon} />
      <span>{short}</span>
    </button>
  );
}
