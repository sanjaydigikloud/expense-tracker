import express from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { all, get, run, initDb, isRemote, CATEGORIES } from "./db.js";
import { authRoutes, requireLogin, authRequired } from "./auth.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.set("trust proxy", 1); // behind Render's HTTPS proxy, so req.secure is correct
app.use(express.json());

// ---------- helpers ----------

// Convert a database row into the shape the frontend uses.
const toExpense = (row) => ({
  id: Number(row.id),
  title: row.title,
  amount: Number(row.amount_cents) / 100,
  category: row.category,
  date: row.date,
  note: row.note,
});

// Check incoming data before it touches the database.
function validate(body = {}) {
  const errors = [];
  const title = String(body.title ?? "").trim();
  const amount = Number(body.amount);
  const category = body.category;
  const date = String(body.date ?? "");
  const note = String(body.note ?? "").trim();

  if (!title || title.length > 100) errors.push("Title is required (max 100 characters).");
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000)
    errors.push("Amount must be a positive number.");
  if (!CATEGORIES.includes(category)) errors.push("Choose a valid category.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))
    errors.push("Date must be a valid date (YYYY-MM-DD).");
  if (note.length > 500) errors.push("Note can be at most 500 characters.");

  return {
    errors,
    value: { title, amount_cents: Math.round(amount * 100), category, date, note },
  };
}

// Build a WHERE clause from ?month=YYYY-MM&category=Food
function buildFilters(query) {
  const where = [];
  const params = [];
  if (/^\d{4}-\d{2}$/.test(query.month ?? "")) {
    where.push("date LIKE ?");
    params.push(`${query.month}-%`);
  }
  if (CATEGORIES.includes(query.category)) {
    where.push("category = ?");
    params.push(query.category);
  }
  return { sql: where.length ? `WHERE ${where.join(" AND ")}` : "", params };
}

const findById = (id) => get("SELECT * FROM expenses WHERE id = ?", [id]);

// ---------- open routes ----------

// Open /api/health in a browser to check where data is stored ("online" or "local").
app.get("/api/health", (req, res) =>
  res.json({ ok: true, database: isRemote ? "online" : "local", login: authRequired ? "on" : "off" })
);
authRoutes(app);

// ---------- everything below needs a login (when a password is set) ----------

app.use("/api", requireLogin);

app.get("/api/categories", (req, res) => res.json(CATEGORIES));

// List expenses (newest first), optionally filtered.
app.get("/api/expenses", async (req, res) => {
  const { sql, params } = buildFilters(req.query);
  const rows = await all(`SELECT * FROM expenses ${sql} ORDER BY date DESC, id DESC`, params);
  res.json(rows.map(toExpense));
});

// Totals for the dashboard.
app.get("/api/summary", async (req, res) => {
  const { sql, params } = buildFilters(req.query);
  const [totals, byCategory] = await Promise.all([
    get(`SELECT COUNT(*) AS count, COALESCE(SUM(amount_cents), 0) AS total FROM expenses ${sql}`, params),
    all(
      `SELECT category, SUM(amount_cents) AS total, COUNT(*) AS count
       FROM expenses ${sql} GROUP BY category ORDER BY total DESC`,
      params
    ),
  ]);

  res.json({
    count: Number(totals.count),
    total: Number(totals.total) / 100,
    byCategory: byCategory.map((r) => ({
      category: r.category,
      total: Number(r.total) / 100,
      count: Number(r.count),
    })),
  });
});

// Create
app.post("/api/expenses", async (req, res) => {
  const { errors, value } = validate(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(" ") });

  const result = await run(
    "INSERT INTO expenses (title, amount_cents, category, date, note) VALUES (?, ?, ?, ?, ?)",
    [value.title, value.amount_cents, value.category, value.date, value.note]
  );
  res.status(201).json(toExpense(await findById(Number(result.lastInsertRowid))));
});

// Update
app.put("/api/expenses/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { errors, value } = validate(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(" ") });

  const result = await run(
    "UPDATE expenses SET title = ?, amount_cents = ?, category = ?, date = ?, note = ? WHERE id = ?",
    [value.title, value.amount_cents, value.category, value.date, value.note, id]
  );
  if (result.rowsAffected === 0) return res.status(404).json({ error: "Expense not found." });
  res.json(toExpense(await findById(id)));
});

// Delete
app.delete("/api/expenses/:id", async (req, res) => {
  const result = await run("DELETE FROM expenses WHERE id = ?", [Number(req.params.id)]);
  if (result.rowsAffected === 0) return res.status(404).json({ error: "Expense not found." });
  res.status(204).end();
});

// ---------- salary ----------

const MONTH_RE = /^\d{4}-\d{2}$/;

// Salary, money spent and what's left. With ?month=YYYY-MM it covers that month,
// without it, all time. Category filters are ignored: every expense comes off the salary.
app.get("/api/salary", async (req, res) => {
  const month = MONTH_RE.test(req.query.month ?? "") ? req.query.month : null;

  const [salaryRow, spentRow, last] = await Promise.all([
    month
      ? get("SELECT amount_cents AS v FROM salaries WHERE month = ?", [month])
      : get("SELECT SUM(amount_cents) AS v FROM salaries"),
    month
      ? get("SELECT COALESCE(SUM(amount_cents), 0) AS v FROM expenses WHERE date LIKE ?", [`${month}-%`])
      : get("SELECT COALESCE(SUM(amount_cents), 0) AS v FROM expenses"),
    // The most recent salary, so the app can suggest it for a new month.
    get("SELECT amount_cents AS v FROM salaries ORDER BY month DESC LIMIT 1"),
  ]);

  const salary = salaryRow?.v == null ? null : Number(salaryRow.v);
  const spent = Number(spentRow.v);

  res.json({
    month,
    salary: salary === null ? null : salary / 100,
    spent: spent / 100,
    left: salary === null ? null : (salary - spent) / 100,
    lastSalary: last ? Number(last.v) / 100 : null,
  });
});

// Set (or change) the salary for a month.
app.put("/api/salary/:month", async (req, res) => {
  const { month } = req.params;
  const amount = Number(req.body?.amount);
  if (!MONTH_RE.test(month)) return res.status(400).json({ error: "Month must be YYYY-MM." });
  if (!Number.isFinite(amount) || amount < 0 || amount > 1_000_000_000)
    return res.status(400).json({ error: "Salary must be zero or a positive number." });

  await run(
    `INSERT INTO salaries (month, amount_cents) VALUES (?, ?)
     ON CONFLICT(month) DO UPDATE SET amount_cents = excluded.amount_cents`,
    [month, Math.round(amount * 100)]
  );
  res.json({ month, salary: amount });
});

// Remove the salary for a month.
app.delete("/api/salary/:month", async (req, res) => {
  await run("DELETE FROM salaries WHERE month = ?", [req.params.month]);
  res.status(204).end();
});

// Unknown API route
app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));

// ---------- the app itself ----------
// After `npm run build` in frontend/, this server also serves the finished app,
// so everything runs from one address (http://localhost:5000).
const dist = fileURLToPath(new URL("../frontend/dist", import.meta.url));
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/.*/, (req, res) => res.sendFile("index.html", { root: dist }));
}

// Anything that throws ends up here instead of crashing the server.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.expose ? err.message : "Something went wrong." });
});

await initDb();
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  console.log(`Database: ${isRemote ? "Turso (online)" : "local file"} · Login: ${authRequired ? "on" : "off"}`);
  if (existsSync(dist)) console.log(`App available at http://localhost:${PORT}`);
});
