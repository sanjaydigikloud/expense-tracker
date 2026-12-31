import { useEffect, useState } from "react";
import { api } from "../api.js";
import { money } from "../format.js";
import { monthLabel } from "../period.js";

// Every month of the chosen year: salary, extra money, spent and what was left.
export default function MonthsPage({ period, version, onOpenMonth }) {
  const year = period.anchor.slice(0, 4);
  const selectedMonth = period.anchor.slice(0, 7);
  const [months, setMonths] = useState([]);
  const [yearBudget, setYearBudget] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([api.history(year), api.budget(period)]).then(([h, b]) => {
      if (!alive) return;
      setMonths(h);
      setYearBudget(b);
    });
    return () => {
      alive = false;
    };
  }, [year, period, version]);

  return (
    <>
      {yearBudget && (
        <section className="year-card">
          <span className="muted">Year {year}</span>
          <div className="year-stats">
            <div>
              <small>Salary</small>
              <strong>{yearBudget.salary === null ? "–" : money(yearBudget.salary)}</strong>
            </div>
            <div>
              <small>Extra money</small>
              <strong>{money(yearBudget.extra)}</strong>
            </div>
            <div>
              <small>Spent</small>
              <strong>{money(yearBudget.spent)}</strong>
            </div>
            <div>
              <small>{yearBudget.left !== null && yearBudget.left < 0 ? "Over" : "Left"}</small>
              <strong className={yearBudget.left !== null && yearBudget.left < 0 ? "neg" : ""}>
                {yearBudget.left === null ? "–" : money(Math.abs(yearBudget.left))}
              </strong>
            </div>
          </div>
        </section>
      )}

      <section className="card">
        <h2>Every month of {year}</h2>
        {months.length === 0 ? (
          <p className="muted">Nothing recorded in {year} yet. Use ‹ › above to see other years.</p>
        ) : (
          <ul className="months">
            {months.map((m) => {
              const pct = m.income ? Math.min(100, (m.spent / m.income) * 100) : 100;
              const over = m.left !== null && m.left < 0;
              return (
                <li key={m.month}>
                  <button className={m.month === selectedMonth ? "month active" : "month"} onClick={() => onOpenMonth(m.month)}>
                    <span className="month-top">
                      <strong>{monthLabel(m.month)}</strong>
                      <span className={over ? "month-left over" : "month-left"}>
                        {m.left === null ? `${money(m.spent)} spent` : `${over ? "Over" : "Left"} ${money(Math.abs(m.left))}`}
                      </span>
                    </span>
                    {m.income !== null && (
                      <span className="month-bar">
                        <span style={{ width: `${pct}%` }} className={over ? "over" : ""} />
                      </span>
                    )}
                    <span className="month-sub">
                      {m.salary !== null && <>Salary {money(m.salary)} · </>}
                      {m.extra > 0 && <>Extra {money(m.extra)} · </>}
                      Spent {money(m.spent)} · {m.count} {m.count === 1 ? "expense" : "expenses"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
