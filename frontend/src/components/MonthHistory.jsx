import { money } from "../format.js";

const monthName = (m) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
};

// One row per month: salary, spent and what was left. Tap a month to open it.
export default function MonthHistory({ months, current, onPick }) {
  if (months.length === 0) {
    return <p className="muted">Your months will appear here once you add a salary or an expense.</p>;
  }

  return (
    <ul className="months">
      {months.map((m) => {
        const pct = m.salary ? Math.min(100, (m.spent / m.salary) * 100) : 0;
        const over = m.left !== null && m.left < 0;
        return (
          <li key={m.month}>
            <button
              className={m.month === current ? "month active" : "month"}
              onClick={() => onPick(m.month)}
            >
              <span className="month-top">
                <strong>{monthName(m.month)}</strong>
                <span className={over ? "month-left over" : "month-left"}>
                  {m.left === null ? money(m.spent) + " spent" : (over ? "Over " : "Left ") + money(Math.abs(m.left))}
                </span>
              </span>
              {m.salary !== null && (
                <span className="month-bar">
                  <span style={{ width: `${pct}%` }} className={over ? "over" : ""} />
                </span>
              )}
              <span className="month-sub">
                {m.salary !== null && <>Salary {money(m.salary)} · </>}
                Spent {money(m.spent)} · {m.count} {m.count === 1 ? "expense" : "expenses"}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
