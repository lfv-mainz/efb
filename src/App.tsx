import { AircraftScreen } from './aircraft/AircraftScreen';
import { useLanguage } from './i18n/language';
import { t } from './i18n';
import { Fragment, useEffect, useState } from 'react';
import { TitleSlot } from './TitleBar';
import { OfflineStart } from './pwa/OfflineStart';
import { RefreshButton } from './pwa/RefreshButton';
import { InfoScreen } from './info/InfoScreen';
import { ExportScreen } from './export/ExportScreen';
import { AirportScreen } from './airport/AirportScreen';
import { EmergencyScreen } from './emergency/EmergencyScreen';
import { ContactsScreen } from './contacts/ContactsScreen';
import { Icon } from './navigation/Icon';
import { SettingsScreen } from './settings/SettingsScreen';
import { Navigation } from './navigation/Navigation';
import { SubTabs } from './navigation/SubTabs';
import { AircraftStrip } from './aircraft/AircraftStrip';
import { MbScreen } from './mb/MbScreen';
import { TlScreen } from './tl/TlScreen';
import { PerfScreen } from './perf/PerfScreen';
import { SheetScreen } from './sheet/SheetScreen';
import { Disclaimer } from './disclaimer/Disclaimer';
import { type Route, useRoute } from './route';
import { WeatherScreen } from './weather/WeatherScreen';

function Screen({ route }: { route: Route }) {
  if (route.screen === 'mb') return <MbScreen registration={route.registration} />;
  if (route.screen === 'tl') return <TlScreen registration={route.registration} />;
  if (route.screen === 'perf') return <PerfScreen registration={route.registration} />;
  if (route.screen === 'sheet') return <SheetScreen registration={route.registration} />;
  if (route.screen === 'aircraft') return <AircraftScreen registration={route.registration} />;
  if (route.screen === 'airport') return <AirportScreen />;
  if (route.screen === 'contacts') return <ContactsScreen />;
  if (route.screen === 'settings') return <SettingsScreen />;
  if (route.screen === 'info') return <InfoScreen />;
  if (route.screen === 'export') return <ExportScreen />;
  if (route.screen === 'emergency') return <EmergencyScreen />;
  return <WeatherScreen />;
}

function Header({ route, titleRef }: { route: Route; titleRef: (slot: HTMLElement | null) => void }) {
  return (
    <header>
      <div className="brand">
        <img src={`${import.meta.env.BASE_URL}badge.png`} alt="Luftfahrtverein Mainz" />
        <div className="bar-title" ref={titleRef} />
        <RefreshButton />
        <a
          className="tool emergency"
          href="#/notfall"
          aria-label={t().emergency.title}
          aria-current={route.screen === 'emergency' ? 'page' : undefined}
        >
          <Icon name="emergency" />
          <span className="label">{t().emergency.title}</span>
        </a>
      </div>
      <AircraftStrip route={route} />
      <Navigation route={route} />
    </header>
  );
}

export function App() {
  // A new language redraws everything, so plain calls to t() are enough everywhere.
  const lang = useLanguage();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const route = useRoute();
  const [titleSlot, setTitleSlot] = useState<HTMLElement | null>(null);
  // Asked again at every start; in an emergency nothing has to be agreed to first.
  const [accepted, setAccepted] = useState(false);

  return (
    <Fragment key={lang}>
      {accepted || route.screen === 'emergency' ? (
        <>
          <Header route={route} titleRef={setTitleSlot} />
          <main>
            <TitleSlot.Provider value={titleSlot}>
              <SubTabs route={route} />
              <Screen route={route} />
            </TitleSlot.Provider>
          </main>
        </>
      ) : (
        <>
          <OfflineStart />
          {/* Who runs this must be readable without agreeing to anything. */}
          {route.screen === 'info' ? (
            <main>
              <InfoScreen />
              {/* No menu yet, and an installed app has no back button. */}
              <a className="action wide" href="#/">
                {t().info.back}
              </a>
            </main>
          ) : (
            <Disclaimer onAccept={() => setAccepted(true)} />
          )}
        </>
      )}
    </Fragment>
  );
}
