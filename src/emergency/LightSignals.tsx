import { t } from '../i18n';

// SERA Appendix 1, 3.1: Regulation (EU) 923/2012, as amended to 2025-05-01. Colour and whether it
// flashes, with the meaning in the air and on the ground.
const SIGNALS = [
  ['steadyGreen', '#2e9e4f'],
  ['steadyRed', '#d93a2b'],
  ['flashingGreen', '#2e9e4f'],
  ['flashingRed', '#d93a2b'],
  ['flashingWhite', '#ffffff'],
  ['redPyrotechnic', '#d93a2b'],
] as const;

/** What the tower's lights mean when the radio is silent. */
export function LightSignals() {
  const words = t().emergency.lights;
  return (
    <details className="lights">
      <summary>{words.title}</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">{words.signal}</th>
            <th scope="col">{words.inFlight}</th>
            <th scope="col">{words.onGround}</th>
          </tr>
        </thead>
        <tbody>
          {SIGNALS.map(([key, colour]) => {
            const [signal, inFlight, onGround] = words[key];
            return (
              <tr key={key}>
                <th scope="row">
                  <span className={key.startsWith('flashing') ? 'lamp flashing' : 'lamp'} style={{ color: colour }} />
                  {signal}
                </th>
                <td>{inFlight}</td>
                <td>{onGround}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="hint">{words.inDueCourse}</p>
      <p>{words.ackFlight}</p>
      <p>{words.ackGround}</p>
      <p className="hint">{words.source}</p>
    </details>
  );
}
