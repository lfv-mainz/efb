import { PageTitle } from '../PageTitle';
import { day } from '../i18n/format';
import { fromData, t } from '../i18n';
import { ButtonLink } from '../ButtonLink';
import { CallButtons } from '../CallButtons';
import data from '../generated/contacts.json';

type Group = (typeof data.groups)[number];

function GroupSection({ group }: { group: Group }) {
  return (
        <section aria-label={fromData(group.title)}>
          <h2>{fromData(group.title)}</h2>
          <ul>
            {group.entries.map((entry) => (
              <li key={entry.role}>
                <p>
                  <span className="hint">{fromData(entry.role)}</span>
                  <br />
                  {entry.names.join(', ')}
                </p>
              </li>
            ))}
          </ul>
          <p className="hint">{t().contacts.asOf(day(group.stand))}</p>
        </section>
  );
}

export function ContactsScreen() {
  // Club-wide groups on the left of the tablet layout, the two flying areas on the right.
  const left = data.groups.slice(0, 2);
  const right = data.groups.slice(2);
  return (
    <>
      <PageTitle title={t().contacts.title}>{t().contacts.subtitle}</PageTitle>
      <div className="columns">
        <div>
      <section aria-label={t().contacts.club}>
        <h2>{t().contacts.club}</h2>
        <CallButtons>
          <ButtonLink
            href="https://edfz.de/verein/downloads-links/"
            icon="download"
            short={t().contacts.documentsShort}
            title={t().contacts.documents}
          />
        </CallButtons>
      </section>
          {left.map((group) => (
            <GroupSection key={group.title} group={group} />
          ))}
        </div>
        <div>
          {right.map((group) => (
            <GroupSection key={group.title} group={group} />
          ))}
        </div>
      </div>
    </>
  );
}
