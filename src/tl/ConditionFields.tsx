import { t } from '../i18n';
import { Check, Field } from './Fields';
import { RunwayButtons } from './RunwayButtons';
import { OTHER, runwayFor } from './runway';
import { OtherRunway } from './OtherRunway';
import type { Conditions } from './saved';
import { WeatherAge } from './WeatherAge';

interface Props {
  conditions: Conditions;
  onChange: (patch: Partial<Conditions>) => void;
}

export function ConditionFields({ conditions, onChange }: Props) {
  // A new wind makes the choice between 07 and 25 open again; another airfield stays chosen.
  const reopen = conditions.runway === OTHER ? {} : { runway: '' };
  const WEATHER = ['windDirectionDeg', 'windKt', 'gustKt', 'tempC', 'qnhHpa'] as const;
  const emptied = { windDirectionDeg: '', windKt: '', gustKt: '', tempC: '', qnhHpa: '', asOf: '' };
  // Typed values date from now; editing one of older values does not renew the others.
  const typed = (key: keyof Conditions, v: string) => {
    const any = WEATHER.some((name) => (name === key ? v : conditions[name]) !== '');
    const asOf = any ? conditions.asOf || new Date().toISOString() : '';
    const wind = key === 'windKt' || key === 'windDirectionDeg';
    onChange({ [key]: v, asOf, ...(wind ? reopen : {}) });
  };
  const field = (label: string, key: keyof Conditions, signed = false) => (
    <Field
      label={label}
      signed={signed}
      value={String(conditions[key])}
      onChange={(v) => (WEATHER.some((name) => name === key) ? typed(key, v) : onChange({ [key]: v }))}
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
      <WeatherAge asOf={conditions.asOf} onClear={() => onChange({ ...emptied, ...reopen })} />
      <div className="checks">
        <Check label={t().tl.grass} checked={conditions.grass} onChange={(grass) => onChange({ grass })} />
        <Check label={t().tl.wet} checked={conditions.wet} onChange={(wet) => onChange({ wet })} />
        <Check label={t().tl.safety} checked={conditions.safety} onChange={(safety) => onChange({ safety })} />
      </div>
    </>
  );
}
