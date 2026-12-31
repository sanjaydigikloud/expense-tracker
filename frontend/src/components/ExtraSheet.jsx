import { useEffect, useState } from "react";
import { api } from "../api.js";
import { money, prettyDate } from "../format.js";
import { monthLabel } from "../period.js";

const blank = (date) => ({ id: null, amount: "", note: "", date });

// Bottom sheet for money that didn't come from the salary: gifts, refunds, freelance work...
export default function ExtraSheet({ monthKey, defaultDate, onClose, onSaved }) {
  const [form, setForm] = useState(blank(defaultDate));
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.extras(monthKey).then(setEntries, (err) => setError(err.message));
  }, [monthKey]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function run(task) {
    setError("");
    setBusy(true);
    try {
      await task();
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  function save(e) {
    e.preventDefault();
    run(() => api.saveExtra(form));
  }

  function remove() {
    if (confirm("Delete this extra money?")) run(() => api.removeExtra(form.id));
  }

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label="Extra money">
      <div className="sheet-backdrop" onClick={onClose} />
      <form className="sheet" onSubmit={save}>
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-head">
          <h2>{form.id ? "Edit extra money" : "Add extra money"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <p className="muted small sheet-hint">Money that isn't from your salary. It's added to what you have left.</p>

        <label className="amount-field">
          <span>Amount</span>
          <input type="number" inputMode="decimal" step="0.01" min="0.01" placeholder="0.00" autoFocus value={form.amount} onChange={set("amount")} />
        </label>

        <label className="field">
          <span className="field-label">
            Where from? <span className="muted">(optional)</span>
          </span>
          <input type="text" maxLength={100} placeholder="e.g. Gift, refund, freelance" value={form.note} onChange={set("note")} />
        </label>

        <label className="field">
          <span className="field-label">Date</span>
          <input type="date" value={form.date} onChange={set("date")} required />
        </label>

        {error && <p className="error">{error}</p>}

        <div className="sheet-actions">
          {form.id && (
            <button type="button" className="danger-btn" onClick={remove} disabled={busy}>
              Delete
            </button>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Saving…" : form.id ? "Save changes" : "Add extra money"}
          </button>
        </div>

        {entries.length > 0 && (
          <div className="field">
            <span className="field-label">Added in {monthLabel(monthKey)} (tap to edit)</span>
            <ul className="list">
              {entries.map((x) => (
                <li key={x.id}>
                  <button
                    type="button"
                    className={x.id === form.id ? "extra-row active" : "extra-row"}
                    onClick={() => setForm(x.id === form.id ? blank(defaultDate) : { ...x, amount: String(x.amount) })}
                  >
                    <span className="item-main">
                      <strong>{x.note || "Extra money"}</strong>
                      <span className="item-sub">{prettyDate(x.date)}</span>
                    </span>
                    <span className="amount plus">+{money(x.amount)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </div>
  );
}
