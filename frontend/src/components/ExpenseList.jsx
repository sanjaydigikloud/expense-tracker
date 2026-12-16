import { money, prettyDate } from "../format.js";
import { styleFor } from "../categories.js";
import { PhotoImg } from "./Photo.jsx";

// Expenses grouped by day. Tap a row to edit it, tap a photo to view it.
export default function ExpenseList({ expenses, onEdit, onViewPhoto }) {
  if (expenses.length === 0) {
    return (
      <div className="empty">
        <img src="/logo.svg" alt="" />
        <p>
          No expenses here yet.
          <br />
          Tap <strong>+</strong> to add one.
        </p>
      </div>
    );
  }

  const days = [];
  for (const e of expenses) {
    const last = days.at(-1);
    if (last && last.date === e.date) last.items.push(e);
    else days.push({ date: e.date, items: [e] });
  }

  return (
    <div>
      {days.map((day) => (
        <div key={day.date}>
          <div className="day">
            <span>{prettyDate(day.date)}</span>
            <span>{money(day.items.reduce((t, e) => t + e.amount, 0))}</span>
          </div>
          <ul className="list">
            {day.items.map((e) => {
              const { color, icon } = styleFor(e.category);
              return (
                <li key={e.id}>
                  <div className="item" role="button" tabIndex={0} onClick={() => onEdit(e)} onKeyDown={(k) => k.key === "Enter" && onEdit(e)}>
                    <span className="icon" style={{ background: `${color}2e` }} aria-hidden="true">
                      {icon}
                    </span>
                    <div className="item-main">
                      <strong>{e.note || e.category}</strong>
                      {e.note && <span className="item-sub">{e.category}</span>}
                    </div>
                    {e.photo && (
                      <button
                        className="thumb-btn"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onViewPhoto(e.photo);
                        }}
                        aria-label="View receipt photo"
                      >
                        <PhotoImg name={e.photo} className="thumb" />
                      </button>
                    )}
                    <span className="amount">{money(e.amount)}</span>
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
