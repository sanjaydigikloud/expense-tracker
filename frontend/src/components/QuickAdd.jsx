import { styleFor } from "../categories.js";
import { money } from "../format.js";

// One-tap buttons for things bought often.
export default function QuickAdd({ buttons, onAdd, onEdit }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2>Quick add</h2>
        <button className="chip" onClick={onEdit}>
          {buttons.length ? "Edit" : "+ Add button"}
        </button>
      </div>
      {buttons.length === 0 ? (
        <p className="muted small quick-hint">Make buttons for things you buy often, like Tea or Bus. One tap adds the expense for today.</p>
      ) : (
        <div className="quick">
          {buttons.map((b) => (
            <button key={b.id} className="quick-btn" onClick={() => onAdd(b)} aria-label={`Add ${b.note} ${money(b.amount)}`}>
              <span aria-hidden="true">{styleFor(b.category).icon}</span>
              <span className="quick-text">
                <strong>{b.note}</strong>
                <small>{money(b.amount)}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
