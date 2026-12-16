import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { CATEGORY_STYLE } from "../categories.js";
import { capturePhoto, deletePhoto } from "../photos.js";
import { PhotoImg } from "./Photo.jsx";

// Bottom sheet to add or edit an expense.
// No title needed: amount + category is enough; a note and a receipt photo are optional.
export default function ExpenseSheet({ expense, defaultDate, onClose, onSaved, onViewPhoto }) {
  const editing = Boolean(expense);
  const [form, setForm] = useState(() => ({
    amount: editing ? String(expense.amount) : "",
    category: editing ? expense.category : "Food",
    date: editing ? expense.date : defaultDate,
    note: editing ? expense.note : "",
    photo: editing ? expense.photo : null,
  }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(""); // "" | "photo" | "save" | "delete"
  const newPhotos = useRef([]); // photos taken in this sheet; deleted if not saved
  const saved = useRef(false);

  // Clean up photos taken but not saved when the sheet closes.
  useEffect(
    () => () => {
      if (saved.current) return;
      newPhotos.current.forEach(deletePhoto);
    },
    []
  );

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function addPhoto(source) {
    setError("");
    setBusy("photo");
    try {
      const name = await capturePhoto(source);
      if (!name) return;
      // replacing a photo taken in this sheet: drop the previous one
      if (form.photo && newPhotos.current.includes(form.photo)) await deletePhoto(form.photo);
      newPhotos.current.push(name);
      setForm((f) => ({ ...f, photo: name }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  function removePhoto() {
    if (form.photo && newPhotos.current.includes(form.photo)) deletePhoto(form.photo);
    setForm((f) => ({ ...f, photo: null }));
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    if (!(Number(form.amount) > 0)) return setError("Enter an amount greater than 0.");
    setBusy("save");
    try {
      const data = { ...form, amount: Number(form.amount) };
      if (editing) await api.update(expense.id, data);
      else await api.create(data);
      saved.current = true;
      // photos taken here but replaced before saving
      newPhotos.current.filter((n) => n !== form.photo).forEach(deletePhoto);
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  }

  async function remove() {
    if (!confirm("Delete this expense?")) return;
    setBusy("delete");
    try {
      await api.remove(expense.id);
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  }

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={editing ? "Edit expense" : "Add expense"}>
      <div className="sheet-backdrop" onClick={onClose} />
      <form className="sheet" onSubmit={save}>
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-head">
          <h2>{editing ? "Edit expense" : "Add expense"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <label className="amount-field">
          <span>Amount</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            autoFocus={!editing}
            value={form.amount}
            onChange={set("amount")}
          />
        </label>

        <div className="field">
          <span className="field-label">Category</span>
          <div className="cat-grid">
            {Object.entries(CATEGORY_STYLE).map(([name, { icon, color }]) => (
              <button
                type="button"
                key={name}
                className={form.category === name ? "cat active" : "cat"}
                style={form.category === name ? { borderColor: color, background: `${color}26` } : undefined}
                onClick={() => setForm((f) => ({ ...f, category: name }))}
              >
                <span aria-hidden="true">{icon}</span>
                {name}
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span className="field-label">Date</span>
          <input type="date" value={form.date} onChange={set("date")} required />
        </label>

        <label className="field">
          <span className="field-label">
            Note <span className="muted">(optional)</span>
          </span>
          <textarea rows={2} maxLength={500} placeholder="e.g. Lunch with team" value={form.note} onChange={set("note")} />
        </label>

        <div className="field">
          <span className="field-label">
            Receipt photo <span className="muted">(optional)</span>
          </span>
          {form.photo ? (
            <div className="photo-preview">
              <button type="button" className="thumb-btn" onClick={() => onViewPhoto(form.photo)} aria-label="View photo">
                <PhotoImg name={form.photo} className="preview-img" />
              </button>
              <div className="photo-actions">
                <button type="button" className="secondary" onClick={() => addPhoto("camera")} disabled={!!busy}>
                  📷 Retake
                </button>
                <button type="button" className="secondary" onClick={() => addPhoto("album")} disabled={!!busy}>
                  🖼️ Album
                </button>
                <button type="button" className="link danger" onClick={removePhoto} disabled={!!busy}>
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="photo-buttons">
              <button type="button" className="secondary" onClick={() => addPhoto("camera")} disabled={!!busy}>
                📷 Camera
              </button>
              <button type="button" className="secondary" onClick={() => addPhoto("album")} disabled={!!busy}>
                🖼️ Album
              </button>
            </div>
          )}
          {busy === "photo" && <span className="muted small">Saving photo…</span>}
        </div>

        {error && <p className="error">{error}</p>}

        <div className="sheet-actions">
          {editing && (
            <button type="button" className="danger-btn" onClick={remove} disabled={!!busy}>
              Delete
            </button>
          )}
          <button type="submit" className="primary" disabled={!!busy}>
            {busy === "save" ? "Saving…" : editing ? "Save changes" : "Add expense"}
          </button>
        </div>
      </form>
    </div>
  );
}
