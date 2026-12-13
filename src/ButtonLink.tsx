import { Icon, type IconName } from './navigation/Icon';

interface Props {
  href: string;
  icon: IconName;
  /** The one word shown under the icon. */
  short: string;
  /** The full name, read out and shown on hover. */
  title: string;
  /** A full-width button that shows the whole name. */
  wide?: boolean;
}

// A link to another site, drawn as a small icon tile or a wide button. Opens in a new tab.
export function ButtonLink({ href, icon, short, title, wide = false }: Props) {
  return (
    <a
      className={wide ? 'action wide' : 'action tile'}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={title}
      title={title}
    >
      <Icon name={icon} />
      <span>{wide ? title : short}</span>
    </a>
  );
}
