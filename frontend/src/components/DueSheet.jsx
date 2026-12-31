import { useEffect, useState } from "react";
import { api, splitShares } from "../api.js";
import { money, today } from "../format.js";
import CategoryGrid from "./CategoryGrid.jsx";

const KINDS = [
  ["lent", "I gave"],
  ["borrowed", "I took"],
  ["split", "Split a bill"],
];

// Bottom sheet to record money given to or taken from a friend, or to split a bill the user paid.
export default function DueSheet({ due, onClose, onSaved, onNewCategory }) {
  const [form, setForm] = useState(() =>
    due
      ? { ...due, amount: String(due.amount) }
      : { id: null, type: "lent", person: "", amount: "", date: today(), note: "", people: [], category: "Food", addExpense: true }
  );
  const [friends, setFriends] = useState([]); // names used before
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const change = (patch) => setForm((f) => ({ ...f, ...patch }));
  const set = (key) => (e) => change({ [key]: e.target.value });
  const split = form.type === "split";

  useEffect(() => {
    api.dues().then((d) => setFriends(d.people.map((p) => p.name)));
  }, []);

  const has = (list, name) => list.some((p) => p.toLowerCase() === name.toLowerCase());

  // The typed name joins the split when "Add" is tapped, or by itself on saving.
  const typed = form.person.trim();
  const people = split ? (typed && !has(form.people, typed) ? [...form.people, typed] : form.people) : [];
  const cents = Math.round(Number(form.amount) * 100);
  const shares = split && people.length && cents > 0 ? splitShares(cents, people.length) : null;

  function pick(name) {
    if (!split) return change({ person: name });
    change({ people: has(form.people, name) ? form.people.filter((p) => p !== name) : [...form.people, name] });
  }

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
    run(() => (split ? api.splitBill({ ...form, people }) : api.saveDue(form)));
  }

  const choices = split ? [...form.people, ...friends.filter((f) => !has(form.people, f))] : friends;

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={due ? "Edit due" : "Add due"}>
      <div className="sheet-backdrop" onClick={onClose} />
      <form className="sheet" onSubmit={save}>
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-head">
          <h2>{due ? "Edit due" : "Add due"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="seg">
          {KINDS.filter(([id]) => !due || id !== "split").map(([id, label]) => (
            <button type="button" key={id} aria-pressed={form.type === id} className={form.type === id ? "active" : ""} onClick={() => change({ type: id })}>
              {label}
            </button>
          ))}
        </div>

        <label className="amount-field">
          <span>{split ? "Total bill you paid" : form.type === "lent" ? "Amount they owe you" : "Amount you owe them"}</span>
          <input type="number" inputMode="decimal" step="0.01" min="0.01" placeholder="0.00" autoFocus={!due} value={form.amount} onChange={set("amount")} />
        </label>

        <div className="field">
          <span className="field-label">{split ? "Split with" : "Friend"}</span>
          <div className="name-row">
            <input type="text" maxLength={40} placeholder="Friend's name" aria-label="Friend's name" value={form.person} onChange={set("person")} />
            {split && (
              <button type="button" className="secondary" disabled={!typed} onClick={() => change({ people, person: "" })}>
                Add
              </button>
            )}
          </div>
          {choices.length > 0 && (
            <div className="wrap-chips">
              {choices.map((name) => {
                const active = split ? has(form.people, name) : name.toLowerCase() === typed.toLowerCase();
                return (
                  <button type="button" key={name} aria-pressed={active} className={active ? "chip active" : "chip"} onClick={() => pick(name)}>
                    {name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {shares && (
          <div className="split-result">
            <span>
              {people.length === 1 ? people[0] : `Each of ${people.length} friends`} owes <strong>{money(shares.share / 100)}</strong>
            </span>
            <span>
              Your share <strong>{money(shares.mine / 100)}</strong>
            </span>
          </div>
        )}

        {split && (
          <>
            <label className="check">
              <input type="checkbox" checked={form.addExpense} onChange={(e) => change({ addExpense: e.target.checked })} />
              Add my share to Expenses
            </label>
            {form.addExpense && (
              <div className="field">
                <span className="field-label">Category</span>
                <CategoryGrid value={form.category} onChange={(category) => change({ category })} onNew={onNewCategory} />
              </div>
            )}
          </>
        )}

        <label className="field">
          <span className="field-label">
            Note <span className="muted">(optional)</span>
          </span>
          <input type="text" maxLength={100} placeholder="e.g. Movie tickets" value={form.note} onChange={set("note")} />
        </label>

        <label className="field">
          <span className="field-label">Date</span>
          <input type="date" value={form.date} onChange={set("date")} required />
        </label>

        {error && <p className="error">{error}</p>}

        <div className="sheet-actions">
          {due && (
            <button type="button" className="danger-btn" disabled={busy} onClick={() => confirm("Delete this due?") && run(() => api.removeDue(due.id))}>
              Delete
            </button>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {due ? "Save changes" : split ? "Split bill" : "Add due"}
          </button>
        </div>
      </form>
    </div>
  );
}
