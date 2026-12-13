type SwitchProps = { label: string; checked: boolean; onChange: (checked: boolean) => void };

function Switch({ label, checked, onChange }: SwitchProps) {
  return (
    <label className="switch">
      {label}
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

export default Switch;
