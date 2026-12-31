import { useState } from "react";
import { money } from "../format.js";
import { monthLabel, periodPhrase } from "../period.js";

// The red card: salary, extra money, spent and what's left for the month.
export default function BudgetCard({ budget, period, onSaveSalary, onAddExtra }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (!budget) return <div className="hero" />;
  const monthName = monthLabel(budget.monthKey);

  function startEdit() {
    setValue(String(budget.salary ?? budget.lastSalary ?? ""));
    setError("");
    setEditing(true);
  }

  async function save(e) {
    e.preventDefault();
    const amount = Number(value);
    if (value === "" || !(amount >= 0)) return setError("Enter your salary amount.");
    setSaving(true);
    try {
      await onSaveSalary(budget.monthKey, amount);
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
        <span className="hero-label">Salary for {monthName}</span>
        <input
          className="hero-input"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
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

  const buttons = (
    <div className="hero-actions">
      <button className={budget.salary === null ? "hero-btn solid" : "hero-btn"} onClick={startEdit}>
        {budget.salary === null ? "+ Add salary" : "Edit salary"}
      </button>
      <button className="hero-btn" onClick={onAddExtra}>
        + Extra money
      </button>
    </div>
  );

  // No salary or extra money yet: just show what was spent.
  if (budget.income === null) {
    return (
      <div className="hero">
        <span className="hero-label">Spent {periodPhrase(period)}</span>
        <span className="hero-total">{money(budget.spent)}</span>
        {buttons}
      </div>
    );
  }

  const over = budget.left < 0;
  const pct = budget.income > 0 ? Math.min(100, (budget.spent / budget.income) * 100) : 100;

  return (
    <div className={over ? "hero over" : "hero"}>
      <span className="hero-label">{over ? "Over budget" : "Left"} {periodPhrase(period)}</span>
      <span className="hero-total">{money(Math.abs(budget.left))}</span>
      <div className="meter" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="hero-row">
        <span>{budget.salary === null ? "No salary set" : `Salary ${money(budget.salary)}`}</span>
        <span>Spent {money(budget.spent)}</span>
      </div>
      {budget.extra > 0 && (
        <div className="hero-row">
          <span>Extra money +{money(budget.extra)}</span>
        </div>
      )}
      {buttons}
    </div>
  );
}
