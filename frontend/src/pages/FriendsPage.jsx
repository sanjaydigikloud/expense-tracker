import { useEffect, useState } from "react";
import { api } from "../api.js";
import { money, prettyDate, today } from "../format.js";

function Entry({ due, onEdit, onToggle }) {
  const lent = due.type === "lent";
  return (
    <li className={due.settled ? "due settled" : "due"}>
      <button className="due-main" onClick={() => onEdit(due)}>
        <span className="item-main">
          <strong>{due.note || (lent ? "You gave" : "You took")}</strong>
          <span className="item-sub">
            {due.note && (lent ? "You gave · " : "You took · ")}
            {due.settled ? `Paid ${prettyDate(due.settled)}` : prettyDate(due.date)}
          </span>
        </span>
        <span className={lent ? "amount plus" : "amount minus"}>
          {lent ? "+" : "−"}
          {money(due.amount)}
        </span>
      </button>
      <button className="chip" onClick={() => onToggle(due)}>
        {due.settled ? "Undo" : "Paid"}
      </button>
    </li>
  );
}

// Who owes the user, and who the user owes. Kept apart from the monthly budget.
export default function FriendsPage({ version, onEdit, onChanged }) {
  const [data, setData] = useState(null);
  const [showSettled, setShowSettled] = useState({}); // by person

  useEffect(() => {
    let alive = true;
    api.dues().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, [version]);

  if (!data) return null;

  async function settle(dues, date) {
    await api.settleDues(dues.map((d) => d.id), date);
    onChanged();
  }
  const toggle = (d) => settle([d], d.settled ? null : today());

  return (
    <>
      <section className="year-card">
        <div className="year-stats">
          <div>
            <small>You'll get</small>
            <strong>{money(data.toGet)}</strong>
          </div>
          <div>
            <small>You owe</small>
            <strong>{money(data.toPay)}</strong>
          </div>
        </div>
        <small className="due-hint">Dues are kept separate and don't change your monthly balance.</small>
      </section>

      {data.people.length === 0 && (
        <section className="card">
          <div className="empty">
            <img src="/logo.svg" alt="" />
            <p>
              No dues yet.
              <br />
              Tap <strong>+</strong> when you lend, borrow or split a bill.
            </p>
          </div>
        </section>
      )}

      {data.people.map((p) => (
        <section className="card" key={p.name.toLowerCase()}>
          <div className="person">
            <span className="avatar" aria-hidden="true">
              {[...p.name][0].toUpperCase()}
            </span>
            <span className="item-main">
              <strong>{p.name}</strong>
              <span className="item-sub">
                {p.open.length === 0 ? "All settled" : p.balance > 0 ? "owes you" : p.balance < 0 ? "you owe" : "you're even"}
              </span>
            </span>
            {p.open.length > 0 && (
              <span className={p.balance >= 0 ? "amount plus" : "amount minus"}>{money(Math.abs(p.balance))}</span>
            )}
          </div>

          <ul className="dues">
            {p.open.map((d) => (
              <Entry key={d.id} due={d} onEdit={onEdit} onToggle={toggle} />
            ))}
            {showSettled[p.name] && p.settled.map((d) => <Entry key={d.id} due={d} onEdit={onEdit} onToggle={toggle} />)}
          </ul>

          <div className="person-foot">
            {p.open.length > 1 && (
              <button className="secondary" onClick={() => settle(p.open, today())}>
                Settle all
              </button>
            )}
            {p.settled.length > 0 && (
              <button className="link" onClick={() => setShowSettled((s) => ({ ...s, [p.name]: !s[p.name] }))}>
                {showSettled[p.name] ? "Hide" : "Show"} paid ({p.settled.length})
              </button>
            )}
          </div>
        </section>
      ))}
    </>
  );
}
