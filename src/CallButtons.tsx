import airport from './generated/airport.json';

// The public numbers of the airfield and the club. Member numbers never appear here.
export function CallButtons() {
  return (
    <div className="calls">
      {airport.phones.map((phone) => (
        <a key={phone.number} className="action" href={`tel:${phone.number.replaceAll(/[ -]/g, '')}`}>
          <span>{phone.label} anrufen</span> <small>{phone.number}</small>
        </a>
      ))}
    </div>
  );
}
