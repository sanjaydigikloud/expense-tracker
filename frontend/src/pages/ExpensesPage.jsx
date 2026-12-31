import { useEffect, useState } from "react";
import { api } from "../api.js";
import BudgetCard from "../components/BudgetCard.jsx";
import Breakdown from "../components/Breakdown.jsx";
import QuickAdd from "../components/QuickAdd.jsx";
import ExpenseList from "../components/ExpenseList.jsx";
import { applyFilter, filterCount, isFiltering } from "../filter.js";
import { money } from "../format.js";
import { periodKey } from "../period.js";

export default function ExpensesPage({ period, version, filter, onOpenFilter, onClearFilter, onAddExtra, onQuickAdd, onEditQuick, onEdit, onViewPhoto, onChanged }) {
  const [data, setData] = useState({ list: [], summary: null, budget: null, quick: [] });
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    Promise.all([api.list(period), api.summary(period), api.budget(period), api.quickButtons()])
      .then(([list, summary, budget, quick]) => alive && setData({ list, summary, budget, quick }))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [period, version]);

  async function saveSalary(month, amount) {
    await api.setSalary(month, amount);
    onChanged();
  }

  const filtering = isFiltering(filter);
  const active = filterCount(filter);
  const list = applyFilter(data.list, filter);
  const byDay = filter.sort === "newest" || filter.sort === "oldest";

  return (
    <>
      {error && <div className="alert">{error}</div>}

      <BudgetCard key={data.budget?.monthKey} budget={data.budget} period={period} onSaveSalary={saveSalary} onAddExtra={onAddExtra} />

      {data.summary && <QuickAdd buttons={data.quick} onAdd={onQuickAdd} onEdit={onEditQuick} />}

      <Breakdown summary={data.summary} />

      <section className="card">
        <div className="card-head">
          <h2>Expenses</h2>
          <button className={active ? "chip active" : "chip"} onClick={onOpenFilter}>
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path d="M3 6h18M7 12h10M10 18h4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            Filter{active > 0 && ` · ${active}`}
          </button>
        </div>
        {filtering && (
          <div className="filter-result">
            <span>
              {list.length} of {data.list.length} · <strong>{money(list.reduce((t, e) => t + e.amount, 0))}</strong>
            </span>
            <button className="link" onClick={onClearFilter}>
              Clear
            </button>
          </div>
        )}
        {/* a new month or filter starts from the top of the list again */}
        <ExpenseList
          key={`${periodKey(period)} ${JSON.stringify(filter)}`}
          expenses={list}
          byDay={byDay}
          filtering={filtering}
          onEdit={onEdit}
          onViewPhoto={onViewPhoto}
        />
      </section>
    </>
  );
}
