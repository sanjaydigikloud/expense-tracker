import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { thisMonth } from "./format.js";
import ExpenseForm from "./components/ExpenseForm.jsx";
import ExpenseList from "./components/ExpenseList.jsx";
import Summary from "./components/Summary.jsx";
import SalaryCard from "./components/SalaryCard.jsx";
import Login from "./components/Login.jsx";

// "2026-12" -> "in December 2026"; "" -> "all time"
function periodLabel(month) {
  if (!month) return "all time";
  const [y, m] = month.split("-").map(Number);
  return "in " + new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

// Checks whether a login is needed, then shows either the login screen or the tracker.
export default function App() {
  const [auth, setAuth] = useState(null); // { authRequired, loggedIn }

  useEffect(() => {
    api.me().then(setAuth).catch(() => setAuth({ authRequired: false, loggedIn: true }));
    const onUnauthorized = () => setAuth((a) => ({ ...a, authRequired: true, loggedIn: false }));
    window.addEventListener("unauthorized", onUnauthorized);
    return () => window.removeEventListener("unauthorized", onUnauthorized);
  }, []);

  if (!auth) return null;
  if (auth.authRequired && !auth.loggedIn) {
    return <Login onLogin={() => setAuth({ authRequired: true, loggedIn: true })} />;
  }

  async function logout() {
    await api.logout().catch(() => {});
    setAuth({ authRequired: true, loggedIn: false });
  }

  return <Tracker onLogout={auth.authRequired ? logout : null} />;
}

function Tracker({ onLogout }) {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [salaryInfo, setSalaryInfo] = useState(null);
  const [filters, setFilters] = useState({ month: thisMonth(), category: "" });
  const [editing, setEditing] = useState(null); // the expense being edited, or null
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [list, sum, sal] = await Promise.all([
        api.list(filters),
        api.summary(filters),
        api.salary(filters.month),
      ]);
      setExpenses(list);
      setSummary(sum);
      setSalaryInfo(sal);
    } catch (e) {
      setError(`Could not load expenses. Is the backend running? (${e.message})`);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    api.categories().then(setCategories).catch(() => {});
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
          {onLogout && (
            <button className="link" onClick={onLogout}>
              Log out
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
          {loading ? (
            <p className="muted">Loading…</p>
          ) : (
            <ExpenseList
              expenses={expenses}
              editingId={editing?.id}
              onEdit={setEditing}
              onDelete={handleDelete}
            />
          )}
        </section>
      </main>
    </div>
  );
}
