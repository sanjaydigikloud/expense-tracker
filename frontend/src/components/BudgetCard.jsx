import { useState } from "react";
import { money } from "../format.js";
import { monthLabel, periodPhrase } from "../period.js";

// The red card: salary, spent and what's left for the chosen day / month / year.
export default function BudgetCard({ budget, period, onSaveSalary }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (!budget) return <div className="hero" />;
  const monthName = monthLabel(budget.monthKey);

  function startEdit() {
    setValue(String(budget.monthSalary ?? budget.lastSalary ?? ""));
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

  const salaryButton = budget.mode !== "year" && (
    <button className={budget.monthSalary === null ? "hero-btn solid" : "hero-btn"} onClick={startEdit}>
      {budget.monthSalary === null ? `+ Add ${monthLabel(budget.monthKey, "short")} salary` : "Edit salary"}
    </button>
  );

  // Day view: what was spent that day, and what's left in its month.
  if (budget.mode === "day") {
    return (
      <div className="hero">
        <span className="hero-label">Spent {periodPhrase(period)}</span>
        <span className="hero-total">{money(budget.spent)}</span>
        <span className="hero-meta">
          {budget.monthLeft === null
            ? `No salary set for ${monthName}`
            : budget.monthLeft >= 0
              ? `${money(budget.monthLeft)} left in ${monthName}`
              : `${money(-budget.monthLeft)} over budget in ${monthName}`}
        </span>
        {salaryButton}
      </div>
    );
  }

  // Month / year view without a salary.
  if (budget.salary === null) {
    return (
      <div className="hero">
        <span className="hero-label">Spent {periodPhrase(period)}</span>
        <span className="hero-total">{money(budget.spent)}</span>
        {budget.mode === "year" && <span className="hero-meta">Add monthly salaries to see what's left.</span>}
        {salaryButton}
      </div>
    );
  }

  const over = budget.left < 0;
  const pct = budget.salary > 0 ? Math.min(100, (budget.spent / budget.salary) * 100) : 100;

  return (
    <div className={over ? "hero over" : "hero"}>
      <span className="hero-label">{over ? "Over budget" : "Left"} {periodPhrase(period)}</span>
      <span className="hero-total">{money(Math.abs(budget.left))}</span>
      <div className="meter" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="hero-row">
        <span>
          Salary {money(budget.salary)}
          {budget.mode === "year" && ` · ${budget.salaryMonths} mo`}
        </span>
        <span>Spent {money(budget.spent)}</span>
      </div>
      {salaryButton}
    </div>
  );
}
