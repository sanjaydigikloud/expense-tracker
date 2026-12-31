import { useState } from "react";
import { money, prettyDate } from "../format.js";
import { styleFor } from "../categories.js";
import { PhotoImg } from "./Photo.jsx";

const PAGE_SIZE = 10;

// Expenses, a few at a time so the page stays short. Grouped by day, unless
// sorted by amount. Tap a row to edit it, tap a photo to view it.
export default function ExpenseList({ expenses, byDay, filtering, onEdit, onViewPhoto }) {
  const [limit, setLimit] = useState(PAGE_SIZE);

  if (expenses.length === 0) {
    return (
      <div className="empty">
        <img src="/logo.svg" alt="" />
        {filtering ? (
          <p>No expenses match this filter.</p>
        ) : (
          <p>
            No expenses here yet.
            <br />
            Tap <strong>+</strong> to add one.
          </p>
        )}
      </div>
    );
  }

  const shown = expenses.slice(0, limit);
  const hidden = expenses.length - shown.length;

  // Day totals cover the whole day, even if only part of it is showing.
  const dayTotals = {};
  for (const e of expenses) dayTotals[e.date] = (dayTotals[e.date] ?? 0) + e.amount;

  const groups = [];
  for (const e of shown) {
    const last = groups.at(-1);
    if (last && (!byDay || last.date === e.date)) last.items.push(e);
    else groups.push({ date: e.date, items: [e] });
  }

  const subtitle = (e) => [e.note && e.category, !byDay && prettyDate(e.date)].filter(Boolean).join(" · ");

  return (
    <div>
      {groups.map((group) => (
        <div key={group.date}>
          {byDay && (
            <div className="day">
              <span>{prettyDate(group.date)}</span>
              <span>{money(dayTotals[group.date])}</span>
            </div>
          )}
          <ul className="list">
            {group.items.map((e) => {
              const { color, icon } = styleFor(e.category);
              return (
                <li key={e.id}>
                  <div className="item" role="button" tabIndex={0} onClick={() => onEdit(e)} onKeyDown={(k) => k.key === "Enter" && onEdit(e)}>
                    <span className="icon" style={{ background: `${color}2e` }} aria-hidden="true">
                      {icon}
                    </span>
                    <div className="item-main">
                      <strong>{e.note || e.category}</strong>
                      {subtitle(e) && <span className="item-sub">{subtitle(e)}</span>}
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

      {expenses.length > PAGE_SIZE && (
        <div className="more">
          {hidden > 0 && (
            <button className="secondary" onClick={() => setLimit(limit + PAGE_SIZE)}>
              Show more ({hidden} left)
            </button>
          )}
          {limit > PAGE_SIZE && (
            <button className="link" onClick={() => setLimit(PAGE_SIZE)}>
              Show less
            </button>
          )}
        </div>
      )}
    </div>
  );
}
