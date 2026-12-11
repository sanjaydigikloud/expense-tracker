import { useState } from "react";
import { money } from "../format.js";

// The big red card at the top: salary, what's been spent, and what's left.
export default function SalaryCard({ info, label, month, onSave }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (!info) return <div className="hero" />;

  function startEdit() {
    setValue(String(info.salary ?? info.lastSalary ?? ""));
    setError("");
    setEditing(true);
  }

  async function save(e) {
    e.preventDefault();
    const amount = Number(value);
    if (value === "" || !(amount >= 0)) return setError("Enter your salary amount.");
    setSaving(true);
    try {
      await onSave(amount);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <form className="hero" onSubmit={save}>
        <span className="hero-label">Salary {label}</span>
        <input
          className="hero-input"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="0.00"
          aria-label="Salary amount"
        />
        {error && <span className="hero-error">{error}</span>}
        <div className="hero-actions">
          <button type="submit" className="hero-btn solid" disabled={saving}>
            {saving ? "Saving…" : "Save salary"}
          </button>
          <button type="button" className="hero-btn" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  // No salary yet: show what's been spent and offer to add one.
  if (info.salary === null) {
    return (
      <div className="hero">
        <span className="hero-label">Spent {label}</span>
        <span className="hero-total">{money(info.spent)}</span>
        {month ? (
          <button className="hero-btn solid" onClick={startEdit}>+ Add salary</button>
        ) : (
          <span className="hero-meta">Pick a month to add your salary.</span>
        )}
      </div>
    );
  }

  const over = info.left < 0;
  const pct = info.salary > 0 ? Math.min(100, (info.spent / info.salary) * 100) : 100;

  return (
    <div className={over ? "hero over" : "hero"}>
      <span className="hero-label">{over ? `Over budget ${label}` : `Left ${label}`}</span>
      <span className="hero-total">{money(Math.abs(info.left))}</span>
      <div className="meter" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="hero-row">
        <span>Salary {money(info.salary)}</span>
        <span>Spent {money(info.spent)}</span>
      </div>
      {month && (
        <button className="hero-btn" onClick={startEdit}>Edit salary</button>
      )}
    </div>
  );
}
