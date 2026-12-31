import { useState } from "react";
import { CATEGORY_STYLE } from "../categories.js";
import { NO_FILTER, SORTS, monthWeeks } from "../filter.js";
import { today } from "../format.js";
import { monthLabel } from "../period.js";

// Bottom sheet to filter and sort the month's expenses.
export default function FilterSheet({ filter, monthKey, onApply, onClose }) {
  const [form, setForm] = useState(filter);
  const change = (patch) => setForm((f) => ({ ...f, ...patch }));

  const weeks = monthWeeks(monthKey);
  const first = weeks[0][1];
  const last = weeks.at(-1)[2];
  const now = today();
  const ranges = [
    ["Whole month", "", ""],
    ...(now.startsWith(monthKey) ? [["Today", now, now]] : []),
    ...weeks,
  ];

  const toggleCategory = (name) =>
    change({
      categories: form.categories.includes(name)
        ? form.categories.filter((c) => c !== name)
        : [...form.categories, name],
    });

  function apply(e) {
    e.preventDefault();
    const { from, to } = form;
    // Dates picked the wrong way round: swap them.
    onApply(from && to && from > to ? { ...form, from: to, to: from } : form);
  }

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label="Filter expenses">
      <div className="sheet-backdrop" onClick={onClose} />
      <form className="sheet" onSubmit={apply}>
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-head">
          <h2>Filter {monthLabel(monthKey)}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <label className="field">
          <span className="field-label">Search notes</span>
          <input type="search" placeholder="e.g. petrol" value={form.text} onChange={(e) => change({ text: e.target.value })} />
        </label>

        <div className="field">
          <span className="field-label">Dates</span>
          <div className="wrap-chips">
            {ranges.map(([label, from, to]) => {
              const active = form.from === from && form.to === to;
              return (
                <button type="button" key={label} aria-pressed={active} className={active ? "chip active" : "chip"} onClick={() => change({ from, to })}>
                  {label}
                </button>
              );
            })}
          </div>
          <div className="date-range">
            <label>
              <span className="field-label">From</span>
              <input type="date" min={first} max={last} value={form.from} onChange={(e) => change({ from: e.target.value })} />
            </label>
            <label>
              <span className="field-label">To</span>
              <input type="date" min={first} max={last} value={form.to} onChange={(e) => change({ to: e.target.value })} />
            </label>
          </div>
        </div>

        <div className="field">
          <span className="field-label">
            Categories <span className="muted">(pick one or more)</span>
          </span>
          <div className="cat-grid">
            {Object.entries(CATEGORY_STYLE).map(([name, { icon, color }]) => {
              const active = form.categories.includes(name);
              return (
                <button
                  type="button"
                  key={name}
                  aria-pressed={active}
                  className={active ? "cat active" : "cat"}
                  style={active ? { borderColor: color, background: `${color}26` } : undefined}
                  onClick={() => toggleCategory(name)}
                >
                  <span aria-hidden="true">{icon}</span>
                  {name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="field">
          <span className="field-label">Sort by</span>
          <div className="wrap-chips">
            {SORTS.map(([id, label]) => (
              <button type="button" key={id} aria-pressed={form.sort === id} className={form.sort === id ? "chip active" : "chip"} onClick={() => change({ sort: id })}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="sheet-actions">
          <button type="button" className="secondary" onClick={() => onApply(NO_FILTER)}>
            Clear all
          </button>
          <button type="submit" className="primary">
            Show expenses
          </button>
        </div>
      </form>
    </div>
  );
}
