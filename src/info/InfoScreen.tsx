import { ButtonLink } from '../ButtonLink';
import { t } from '../i18n';
import type { IconName } from '../navigation/Icon';
import { PageTitle } from '../PageTitle';

export function InfoScreen() {
  // The club's own pages keep the names German law gives them, so those are not translated.
  const links: [string, string, IconName][] = [
    ['Impressum', 'https://edfz.de/impressum/', 'info'],
    ['Datenschutz', 'https://edfz.de/datenschutz/', 'form'],
    [t().info.source, 'https://github.com/lfv-mainz/efb', 'globe'],
  ];
  return (
    <>
      <PageTitle title={t().info.title}>Luftfahrtverein Mainz</PageTitle>
      <div className="buttons stacked">
        {links.map(([name, href, icon]) => (
          <ButtonLink key={href} href={href} icon={icon} short={name} title={name} wide />
        ))}
      </div>
      <p className="hint">{t().disclaimer.text}</p>
    </>
  );
}
