import { ButtonLink } from '../ButtonLink';
import { CallButtons } from '../CallButtons';
import data from '../generated/contacts.json';

const date = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeZone: 'UTC' });

type Group = (typeof data.groups)[number];

function GroupSection({ group }: { group: Group }) {
  return (
        <section aria-label={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.entries.map((entry) => (
              <li key={entry.role}>
                <p>
                  <span className="hint">{entry.role}</span>
                  <br />
                  {entry.names.join(', ')}
                </p>
              </li>
            ))}
          </ul>
          <p className="hint">Stand {date.format(new Date(group.stand))}</p>
          <div className="buttons">
            <ButtonLink href={group.documentsUrl}>Telefon und E-Mail in der LfV-Cloud</ButtonLink>
          </div>
        </section>
  );
}

export function ContactsScreen() {
  const [first, ...rest] = data.groups;
  return (
    <>
      <h1>Kontakte</h1>
      <div className="columns">
        <div>
      <section aria-label="Flugplatz und Verein">
        <h2>Flugplatz und Verein</h2>
        <CallButtons />
        <div className="buttons">
          <ButtonLink href="https://edfz.de/verein/downloads-links/">Dokumente auf edfz.de</ButtonLink>
        </div>
      </section>
          {first && <GroupSection group={first} />}
        </div>
        <div>
          {rest.map((group) => (
            <GroupSection key={group.title} group={group} />
          ))}
        </div>
      </div>
    </>
  );
}
