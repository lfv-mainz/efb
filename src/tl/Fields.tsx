interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The phone's number pad has no minus sign, so fields that can be negative use the text one. */
  signed?: boolean;
}

export function Field({ label, value, onChange, signed = false }: Props) {
  return (
    <label>
      {label}
      <input
        type="text"
        inputMode={signed ? 'text' : 'decimal'}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}
