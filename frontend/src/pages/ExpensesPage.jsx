import { useEffect, useState } from "react";
import { api } from "../api.js";
import { CATEGORY_STYLE } from "../categories.js";
import BudgetCard from "../components/BudgetCard.jsx";
import Breakdown from "../components/Breakdown.jsx";
import ExpenseList from "../components/ExpenseList.jsx";

export default function ExpensesPage({ period, version, onEdit, onViewPhoto, onChanged }) {
  const [category, setCategory] = useState("");
  const [data, setData] = useState({ list: [], summary: null, budget: null });
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    Promise.all([api.list(period, category), api.summary(period, category), api.budget(period)])
      .then(([list, summary, budget]) => alive && setData({ list, summary, budget }))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [period, category, version]);

  async function saveSalary(month, amount) {
    await api.setSalary(month, amount);
    onChanged();
  }

  return (
    <>
      {error && <div className="alert">{error}</div>}

      <BudgetCard key={`${period.mode}-${data.budget?.monthKey}`} budget={data.budget} period={period} onSaveSalary={saveSalary} />

      <div className="chips" role="tablist" aria-label="Filter by category">
        <button className={category === "" ? "chip active" : "chip"} onClick={() => setCategory("")}>
          All
        </button>
        {Object.entries(CATEGORY_STYLE).map(([name, { icon }]) => (
          <button key={name} className={category === name ? "chip active" : "chip"} onClick={() => setCategory(name)}>
            {icon} {name}
          </button>
        ))}
      </div>

      <Breakdown summary={data.summary} />

      <section className="card">
        <h2>Expenses</h2>
        <ExpenseList expenses={data.list} onEdit={onEdit} onViewPhoto={onViewPhoto} />
      </section>
    </>
  );
}
