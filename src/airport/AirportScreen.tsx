import { PageTitle } from '../PageTitle';
import { fromData, t } from '../i18n';
import { ButtonLink } from '../ButtonLink';
import { CallButtons } from '../CallButtons';
import { airport as data } from '../data';
import { AirfieldDay } from './AirfieldDay';
import { Fob } from './Fob';
import { Webcam } from './Webcam';

type Link = (typeof data.online)[number];

function LinkButtons({ links, wide = false }: { links: Link[]; wide?: boolean }) {
  return links.map((item) => (
    <ButtonLink
      key={item.url}
      href={item.url}
      icon={item.icon}
      short={fromData(item.short)}
      title={fromData(item.title)}
      wide={wide}
    />
  ));
}

export function AirportScreen() {
  return (
    <>
      <PageTitle title="Mainz-Finthen (EDFZ)">{data.address}</PageTitle>
      <div className="columns">
        <div>
          <CallButtons>
            <LinkButtons links={data.online} />
          </CallButtons>
          <AirfieldDay />
          <Webcam />
        </div>
        <div>
          <section aria-label={t().airport.briefing}>
            <h2>{t().airport.briefing}</h2>
            <div className="buttons stacked">
              <LinkButtons links={data.briefing} wide />
            </div>
          </section>
          <Fob />
        </div>
      </div>
    </>
  );
}
