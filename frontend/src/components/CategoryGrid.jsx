import { categoryEntries } from "../categories.js";

// Pick one category. The last tile adds a new one and selects it.
export default function CategoryGrid({ value, onChange, onNew }) {
  return (
    <div className="cat-grid">
      {categoryEntries().map(([name, { icon, color }]) => (
        <button
          type="button"
          key={name}
          aria-pressed={value === name}
          className={value === name ? "cat active" : "cat"}
          style={value === name ? { borderColor: color, background: `${color}26` } : undefined}
          onClick={() => onChange(name)}
        >
          <span aria-hidden="true">{icon}</span>
          <em>{name}</em>
        </button>
      ))}
      <button type="button" className="cat new" onClick={() => onNew(onChange)}>
        <span aria-hidden="true">＋</span>
        <em>New</em>
      </button>
    </div>
  );
}
