import { type ReactNode, useState } from 'react';
import { Footer } from './Footer';
import { AirportScreen } from './airport/AirportScreen';
import { ContactsScreen } from './contacts/ContactsScreen';
import { Icon } from './navigation/Icon';
import { SettingsScreen } from './settings/SettingsScreen';
import { Navigation } from './navigation/Navigation';
import { AircraftScreen } from './aircraft/AircraftScreen';
import { Disclaimer } from './disclaimer/Disclaimer';
import { type Route, useRoute } from './route';
import { readStored, writeStored } from './storage';
import { WeatherScreen } from './weather/WeatherScreen';

const ACCEPTED_KEY = 'efb.disclaimer.v1';

function Screen({ route }: { route: Route }) {
  if (route.screen === 'aircraft') return <AircraftScreen />;
  if (route.screen === 'detail') return <AircraftScreen registration={route.registration} />;
  if (route.screen === 'airport') return <AirportScreen />;
  if (route.screen === 'contacts') return <ContactsScreen />;
  if (route.screen === 'settings') return <SettingsScreen />;
  return <WeatherScreen />;
}

function Header({ route }: { route: Route }) {
  return (
    <header>
      <div className="brand">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Luftfahrtverein Mainz" />
        <span>Electronic Flight Bag</span>
        <a
          className="settings"
          href="#/einstellungen"
          aria-label="Einstellungen"
          aria-current={route.screen === 'settings' ? 'page' : undefined}
        >
          <Icon name="settings" />
        </a>
      </div>
      <Navigation route={route} />
    </header>
  );
}

export function App({ updateStatus }: { updateStatus?: ReactNode }) {
  const route = useRoute();
  const [accepted, setAccepted] = useState(
    () => readStored(ACCEPTED_KEY, (raw) => raw === true) === true,
  );

  const accept = () => {
    writeStored(ACCEPTED_KEY, true);
    setAccepted(true);
  };

  return (
    <>
      {accepted ? (
        <>
          <Header route={route} />
          <main>
            <Screen route={route} />
          </main>
        </>
      ) : (
        <Disclaimer onAccept={accept} />
      )}
      <Footer updateStatus={updateStatus} />
    </>
  );
}
