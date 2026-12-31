import { useEffect, useState } from "react";
import { api } from "../api.js";
import { styleFor } from "../categories.js";
import { money } from "../format.js";
import CategoryGrid from "./CategoryGrid.jsx";

const BLANK = { id: null, note: "", amount: "", category: "Food" };

// Bottom sheet to add, change and delete the quick add buttons.
export default function QuickSheet({ onClose, onChanged, onNewCategory }) {
  const [form, setForm] = useState(BLANK);
  const [buttons, setButtons] = useState([]);
  const [error, setError] = useState("");
  const change = (patch) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    api.quickButtons().then(setButtons);
  }, []);

  // Stays open after saving, so several buttons can be added in a row.
  async function run(task) {
    setError("");
    try {
      await task();
      setButtons(await api.quickButtons());
      setForm(BLANK);
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label="Quick add buttons">
      <div className="sheet-backdrop" onClick={onClose} />
      <form
        className="sheet"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => api.saveQuick(form));
        }}
      >
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-head">
          <h2>{form.id ? "Edit button" : "New quick button"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {buttons.length > 0 && (
          <div className="field">
            <span className="field-label">Your buttons (tap to edit)</span>
            <div className="wrap-chips">
              {buttons.map((b) => (
                <button
                  type="button"
                  key={b.id}
                  className={b.id === form.id ? "chip active" : "chip"}
                  onClick={() => setForm(b.id === form.id ? BLANK : { ...b, amount: String(b.amount) })}
                >
                  {styleFor(b.category).icon} {b.note} {money(b.amount)}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="two-fields">
          <label className="field">
            <span className="field-label">Name</span>
            <input type="text" maxLength={40} placeholder="e.g. Tea" value={form.note} onChange={(e) => change({ note: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">Amount</span>
            <input type="number" inputMode="decimal" step="0.01" min="0.01" placeholder="0.00" value={form.amount} onChange={(e) => change({ amount: e.target.value })} />
          </label>
        </div>

        <div className="field">
          <span className="field-label">Category</span>
          <CategoryGrid value={form.category} onChange={(category) => change({ category })} onNew={onNewCategory} />
        </div>

        {error && <p className="error">{error}</p>}

        <div className="sheet-actions">
          {form.id && (
            <button type="button" className="danger-btn" onClick={() => run(() => api.removeQuick(form.id))}>
              Delete
            </button>
          )}
          <button type="submit" className="primary">
            {form.id ? "Save changes" : "Add button"}
          </button>
        </div>
      </form>
    </div>
  );
}
