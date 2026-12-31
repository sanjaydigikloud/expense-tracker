import { useState } from "react";
import { api } from "../api.js";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "../categories.js";

// Bottom sheet to add or edit one of the user's own categories.
export default function CategorySheet({ category, onClose, onSaved }) {
  const [form, setForm] = useState(() => category ?? { name: "", icon: CATEGORY_ICONS[0], color: CATEGORY_COLORS[0] });
  const [error, setError] = useState("");
  const change = (patch) => setForm((f) => ({ ...f, ...patch }));

  async function save(e) {
    e.preventDefault();
    setError("");
    try {
      onSaved(await api.saveCategory({ ...form, original: category?.name }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove() {
    const n = category.count;
    const moved = n ? ` Its ${n} ${n === 1 ? "expense moves" : "expenses move"} to Other.` : "";
    if (!confirm(`Delete "${category.name}"?${moved}`)) return;
    await api.removeCategory(category.name);
    onSaved(null);
  }

  return (
    <div className="sheet-wrap top" role="dialog" aria-modal="true" aria-label={category ? "Edit category" : "New category"}>
      <div className="sheet-backdrop" onClick={onClose} />
      <form className="sheet" onSubmit={save}>
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-head">
          <h2>{category ? "Edit category" : "New category"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="cat-name">
          <span className="icon" style={{ background: `${form.color}40` }} aria-hidden="true">
            {form.icon}
          </span>
          <input type="text" maxLength={20} placeholder="e.g. Petrol" aria-label="Category name" autoFocus={!category} value={form.name} onChange={(e) => change({ name: e.target.value })} />
        </div>

        <div className="field">
          <span className="field-label">Icon</span>
          <div className="icon-grid">
            {CATEGORY_ICONS.map((icon) => (
              <button type="button" key={icon} aria-pressed={form.icon === icon} className={form.icon === icon ? "active" : ""} onClick={() => change({ icon })}>
                {icon}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">Colour</span>
          <div className="swatches">
            {CATEGORY_COLORS.map((color, i) => (
              <button
                type="button"
                key={color}
                aria-label={`Colour ${i + 1}`}
                aria-pressed={form.color === color}
                className={form.color === color ? "active" : ""}
                style={{ background: color }}
                onClick={() => change({ color })}
              />
            ))}
          </div>
        </div>

        {error && <p className="error">{error}</p>}

        <div className="sheet-actions">
          {category && (
            <button type="button" className="danger-btn" onClick={remove}>
              Delete
            </button>
          )}
          <button type="submit" className="primary">
            {category ? "Save changes" : "Add category"}
          </button>
        </div>
      </form>
    </div>
  );
}
