export function Filter({
  label,
  value,
  options,
  onChange,
  empty,
}) {
  const id = `filter-${label.replaceAll(" ", "-")}`;

  return (
    <div className="filter-group">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{empty}</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}
