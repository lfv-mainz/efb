import { t } from '../i18n';
import { Field } from './Fields';
import type { Conditions } from './saved';

interface Props {
  conditions: Conditions;
  onChange: (patch: Partial<Conditions>) => void;
}

/** The runway of an airfield other than EDFZ. */
export function OtherRunway({ conditions, onChange }: Props) {
  return (
    <div className="fields three">
      <Field
        label={t().tl.heading}
        value={conditions.otherHeadingDeg}
        onChange={(otherHeadingDeg) => onChange({ otherHeadingDeg })}
      />
      <Field
        label={t().tl.length}
        value={conditions.otherLengthM}
        onChange={(otherLengthM) => onChange({ otherLengthM })}
      />
      <Field
        label={t().tl.elevation}
        value={conditions.otherElevationFt}
        onChange={(otherElevationFt) => onChange({ otherElevationFt })}
      />
    </div>
  );
}
