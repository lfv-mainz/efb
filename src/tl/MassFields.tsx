import { t } from '../i18n';
import { Field } from './Fields';
import type { Masses } from './saved';

export function MassFields({ masses, onChange }: { masses: Masses; onChange: (patch: Partial<Masses>) => void }) {
  return (
    <div className="fields">
      <Field label={t().tl.takeoffMass} value={masses.takeoffKg} onChange={(takeoffKg) => onChange({ takeoffKg })} />
      <Field label={t().tl.landingMass} value={masses.landingKg} onChange={(landingKg) => onChange({ landingKg })} />
    </div>
  );
}
