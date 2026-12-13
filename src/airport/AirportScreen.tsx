import { ButtonLink } from '../ButtonLink';
import { CallButtons } from '../CallButtons';
import data from '../generated/airport.json';
import { Webcam } from './Webcam';

function LinkList({ title, links }: { title: string; links: { title: string; url: string }[] }) {
  return (
    <section aria-label={title}>
      <h2>{title}</h2>
      <div className="buttons">
        {links.map((item) => (
          <ButtonLink key={item.url} href={item.url}>
            {item.title}
          </ButtonLink>
        ))}
      </div>
    </section>
  );
}

export function AirportScreen() {
  return (
    <>
      <h1>Flugplatz Mainz-Finthen (EDFZ)</h1>
      <p>{data.address}</p>
      <div className="columns">
        <div>
      <CallButtons />
      <h2>Webcam</h2>
      <Webcam />
        </div>
        <div>
      <LinkList title="Online-Dienste" links={data.online} />
      <LinkList title="Pilot Briefing" links={data.briefing} />
        </div>
      </div>
    </>
  );
}
