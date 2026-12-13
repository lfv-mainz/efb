import { fromData, t } from './i18n';
import type { ReactNode } from 'react';
import airport from './generated/airport.json';
import { Icon } from './navigation/Icon';

// The public numbers of the airfield and the club. Member numbers never appear here.
export function CallButtons({ children }: { children?: ReactNode }) {
  return (
    <div className="buttons">
      {airport.phones.map((phone) => (
        <a
          key={phone.number}
          className="action tile"
          href={`tel:${phone.number.replaceAll(/[ -]/g, '')}`}
          aria-label={`${t().call(fromData(phone.label))} ${phone.number}`}
          title={`${fromData(phone.label)} ${phone.number}`}
        >
          <Icon name="phone" />
          <span>{fromData(phone.short)}</span>
        </a>
      ))}
      {children}
    </div>
  );
}
