// SegmentedChoice.jsx — one of a few, side by side (Settings). Native radios:
// arrow keys and names work by themselves. hc-choice: marked under Windows
// high contrast too (index.css). attr: a data attribute that carries
// each option's id for the checks.

export function SegmentedChoice({ name, label, options, value, onChange, attr }) {
  return (
    <span role="radiogroup" aria-label={label} className="shrink-0 flex rounded-lg border border-neutral-700 overflow-hidden text-xs">
      {options.map((o) => (
        <label
          key={o.id}
          className={`hc-choice h-11 px-3 inline-flex items-center whitespace-nowrap cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-purple-300 ${value === o.id ? "bg-neutral-700 text-neutral-50" : "text-neutral-300 hover:bg-neutral-800"}`}
          {...{ [attr]: o.id }}
        >
          <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="sr-only" />
          {o.label}
        </label>
      ))}
    </span>
  );
}
