import { useState } from "react";
import { today } from "../format.js";

const empty = { title: "", amount: "", category: "Food", date: today(), note: "" };

export default function ExpenseForm({ categories, initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(initial ? { ...initial, amount: String(initial.amount) } : { ...empty, date: today() });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.title.trim()) return setError("Please enter a title.");
    if (!(Number(form.amount) > 0)) return setError("Please enter an amount greater than 0.");

    setSaving(true);
    try {
      await onSubmit({ ...form, amount: Number(form.amount) });
      if (!initial) setForm({ ...empty, category: form.category, date: form.date });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>
        Title
        <input value={form.title} onChange={update("title")} placeholder="e.g. Lunch with team" maxLength={100} />
      </label>

      <div className="row">
        <label>
          Amount
          <input type="number" step="0.01" min="0.01" value={form.amount} onChange={update("amount")} placeholder="0.00" />
        </label>
        <label>
          Date
          <input type="date" value={form.date} onChange={update("date")} required />
        </label>
      </div>

      <label>
        Category
        <select value={form.category} onChange={update("category")}>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>

      <label>
        <span>Note <span className="muted">(optional)</span></span>
        <textarea rows={2} value={form.note} onChange={update("note")} maxLength={500} />
      </label>

      {error && <p className="error">{error}</p>}

      <div className="actions">
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : initial ? "Save changes" : "Add expense"}
        </button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
