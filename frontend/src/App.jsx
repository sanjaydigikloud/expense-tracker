import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { thisMonth } from "./format.js";
import ExpenseForm from "./components/ExpenseForm.jsx";
import ExpenseList from "./components/ExpenseList.jsx";
import Summary from "./components/Summary.jsx";
import SalaryCard from "./components/SalaryCard.jsx";
import MonthHistory from "./components/MonthHistory.jsx";
import Backup from "./components/Backup.jsx";

// "2026-12" -> "in December 2026"; "" -> "all time"
function periodLabel(month) {
  if (!month) return "all time";
  const [y, m] = month.split("-").map(Number);
  return "in " + new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export default function App() {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [salaryInfo, setSalaryInfo] = useState(null);
  const [history, setHistory] = useState([]);
  const [filters, setFilters] = useState({ month: thisMonth(), category: "" });
  const [editing, setEditing] = useState(null); // the expense being edited, or null
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [list, sum, sal, hist] = await Promise.all([
        api.list(filters),
        api.summary(filters),
        api.salary(filters.month),
        api.history(),
      ]);
      setExpenses(list);
      setSummary(sum);
      setSalaryInfo(sal);
      setHistory(hist);
    } catch (e) {
      setError(e.message);
    }
  }, [filters]);

  useEffect(() => {
    api.categories().then(setCategories);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(data) {
    if (editing) await api.update(editing.id, data);
    else await api.create(data);
    setEditing(null);
    await load();
  }

  async function handleSaveSalary(amount) {
    await api.setSalary(filters.month, amount);
    await load();
  }

  async function handleDelete(expense) {
    if (!confirm(`Delete "${expense.title}"?`)) return;
    try {
      await api.remove(expense.id);
      if (editing?.id === expense.id) setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  function pickMonth(month) {
    setFilters((f) => ({ ...f, month }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const setFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <img src="/logo.svg" alt="" />
          <div>
            <h1>Expense Tracker</h1>
            <p>Little spends, tracked by moonlight</p>
          </div>
        </div>
        <div className="filters">
          <input type="month" aria-label="Month" value={filters.month} onChange={setFilter("month")} />
          <select aria-label="Category" value={filters.category} onChange={setFilter("category")}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {filters.month && (
            <button className="link" onClick={() => setFilters((f) => ({ ...f, month: "" }))}>
              All months
            </button>
          )}
        </div>
      </header>

      {error && <div className="alert">{error}</div>}

      <Summary
        summary={summary}
        hero={
          <SalaryCard
            key={filters.month}
            info={salaryInfo}
            label={periodLabel(filters.month)}
            month={filters.month}
            onSave={handleSaveSalary}
          />
        }
      />

      <main className="grid">
        <section className="card">
          <h2>{editing ? "Edit expense" : "Add expense"}</h2>
          <ExpenseForm
            key={editing?.id ?? "new"}
            categories={categories}
            initial={editing}
            onSubmit={handleSave}
            onCancel={editing ? () => setEditing(null) : null}
          />
        </section>

        <section className="card">
          <h2>Expenses</h2>
          <ExpenseList expenses={expenses} editingId={editing?.id} onEdit={setEditing} onDelete={handleDelete} />
        </section>
      </main>

      <section className="grid lower">
        <section className="card">
          <h2>Backup</h2>
          <Backup onRestored={load} />
        </section>
        <section className="card">
          <h2>Every month</h2>
          <MonthHistory months={history} current={filters.month} onPick={pickMonth} />
        </section>
      </section>
    </div>
  );
}
