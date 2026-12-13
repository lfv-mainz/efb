import { t } from '../i18n';
import { Check, Field } from './Fields';
import { RunwayButtons } from './RunwayButtons';
import { OTHER, runwayFor } from './runway';
import { OtherRunway } from './OtherRunway';
import type { Conditions } from './saved';

interface Props {
  conditions: Conditions;
  onChange: (patch: Partial<Conditions>) => void;
}

export function ConditionFields({ conditions, onChange }: Props) {
  // A new wind makes the choice between 07 and 25 open again; another airfield stays chosen.
  const reopen = conditions.runway === OTHER ? {} : { runway: '' };
  const field = (label: string, key: keyof Conditions, signed = false) => (
    <Field
      label={label}
      signed={signed}
      value={String(conditions[key])}
      onChange={(v) => onChange(key === 'windKt' || key === 'windDirectionDeg' ? { [key]: v, ...reopen } : { [key]: v })}
    />
  );

  return (
    <>
      <RunwayButtons current={runwayFor(conditions).id} onChoose={(runway) => onChange({ runway })} />
      {conditions.runway === OTHER && <OtherRunway conditions={conditions} onChange={onChange} />}
      <div className="fields three">
        {field(t().tl.windFrom, 'windDirectionDeg')}
        {field(t().tl.wind, 'windKt')}
        {field(t().tl.gust, 'gustKt')}
        {field(t().tl.temp, 'tempC', true)}
        {field(t().tl.qnh, 'qnhHpa')}
      </div>
      <div className="checks">
        <Check label={t().tl.grass} checked={conditions.grass} onChange={(grass) => onChange({ grass })} />
        <Check label={t().tl.wet} checked={conditions.wet} onChange={(wet) => onChange({ wet })} />
        <Check label={t().tl.safety} checked={conditions.safety} onChange={(safety) => onChange({ safety })} />
      </div>
    </>
  );
}
