import { money, prettyDate } from "../format.js";
import { styleFor } from "../categories.js";

export default function ExpenseList({ expenses, editingId, onEdit, onDelete }) {
  if (expenses.length === 0) {
    return (
      <div className="empty">
        <img src="/logo.svg" alt="" />
        <p>No expenses here yet.<br />Add your first one to get started.</p>
      </div>
    );
  }

  // Group expenses by day (they arrive newest first).
  const days = [];
  for (const e of expenses) {
    const last = days[days.length - 1];
    if (last && last.date === e.date) last.items.push(e);
    else days.push({ date: e.date, items: [e] });
  }

  return (
    <div>
      {days.map((day) => (
        <div key={day.date}>
          <div className="day">{prettyDate(day.date)}</div>
          <ul className="list">
            {day.items.map((e) => {
              const { color, icon } = styleFor(e.category);
              return (
                <li key={e.id} className={e.id === editingId ? "item editing" : "item"}>
                  <span className="icon" style={{ background: `${color}26` }} aria-hidden="true">
                    {icon}
                  </span>
                  <div className="item-main">
                    <strong>{e.title}</strong>
                    <span className="item-sub">
                      {e.category}
                      {e.note && ` · ${e.note}`}
                    </span>
                  </div>
                  <div className="item-side">
                    <span className="amount">{money(e.amount)}</span>
                    <div className="item-actions">
                      <button className="link" onClick={() => onEdit(e)}>Edit</button>
                      <button className="link" onClick={() => onDelete(e)}>Delete</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
